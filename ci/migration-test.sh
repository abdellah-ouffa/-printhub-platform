#!/bin/sh
set -eu

MODE=${1:?Usage: ci/migration-test.sh fresh|upgrade CURRENT_TOOLS_IMAGE [BASELINE_TOOLS_IMAGE]}
CURRENT_IMAGE=${2:?Current tools image required}
BASELINE_IMAGE=${3:-}
POSTGRES_IMAGE=${POSTGRES_IMAGE:-postgres:17-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73}
RUN_ID=${RUN_ID:-$$}
NETWORK=printhub-migration-$RUN_ID
DATABASE=printhub-migration-db-$RUN_ID
OWNER_PASSWORD=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
APP_PASSWORD=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
SECRET=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
EXPECTED=$(find src/migrations -maxdepth 1 -name '[0-9]*_[0-9]*_*.ts' | wc -l | tr -d ' ')

cleanup() {
  docker rm -f "$DATABASE" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT

if [ "$MODE" = upgrade ] && [ -z "$BASELINE_IMAGE" ]; then
  echo 'The upgrade test needs a baseline tools image.' >&2
  exit 2
fi

docker network create "$NETWORK" >/dev/null
docker create --name "$DATABASE" --network "$NETWORK" --network-alias database \
  -e POSTGRES_DB=printhub -e POSTGRES_USER=printhub_owner \
  -e POSTGRES_PASSWORD="$OWNER_PASSWORD" -e APP_PASSWORD="$APP_PASSWORD" \
  "$POSTGRES_IMAGE" >/dev/null
docker cp docker/create-app-role.sh "$DATABASE:/docker-entrypoint-initdb.d/create-app-role.sh"
docker start "$DATABASE" >/dev/null

attempt=0
until docker exec -e PGPASSWORD="$OWNER_PASSWORD" "$DATABASE" \
  psql -h 127.0.0.1 -U printhub_owner -d printhub -tAc 'SELECT 1' >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -gt 60 ]; then
    docker logs "$DATABASE" >&2
    exit 1
  fi
  sleep 1
done

migrate() {
  docker run --rm --network "$NETWORK" \
    -e DATABASE_URL="postgres://printhub_owner:$OWNER_PASSWORD@database:5432/printhub" \
    -e PAYLOAD_SECRET="$SECRET" -e SERVER_URL=http://localhost:3000 \
    "$1" npm run --silent migrate
}

owner_sql() {
  docker exec -i "$DATABASE" psql -v ON_ERROR_STOP=1 -q -U printhub_owner -d printhub -f - <"$1"
}

if [ "$MODE" = upgrade ]; then
  echo "Applying baseline migrations with $BASELINE_IMAGE"
  migrate "$BASELINE_IMAGE"
  owner_sql ci/migrations/seed-baseline.sql
fi

echo "Applying current migrations with $CURRENT_IMAGE"
migrate "$CURRENT_IMAGE"
echo 'Applying current migrations again to confirm there is nothing left'
migrate "$CURRENT_IMAGE"

owner_sql ci/migrations/verify-schema.sql
if [ "$MODE" = upgrade ]; then
  owner_sql ci/migrations/verify-upgrade.sql
fi
docker exec -i -e PGPASSWORD="$APP_PASSWORD" "$DATABASE" \
  psql -v ON_ERROR_STOP=1 -q -h 127.0.0.1 -U printhub_app -d printhub -f - <ci/migrations/runtime-role.sql >/dev/null

APPLIED=$(docker exec "$DATABASE" psql -U printhub_owner -d printhub -tAc \
  "SELECT count(*) FROM payload_migrations WHERE name <> 'dev'")
if [ "$APPLIED" != "$EXPECTED" ]; then
  echo "Expected $EXPECTED applied migrations, found $APPLIED" >&2
  exit 1
fi
echo "Migration $MODE test passed: $APPLIED migrations applied and verified."
