#!/bin/sh
set -eu

PROJECT=${PRINTHUB_COMPOSE_PROJECT:?Set PRINTHUB_COMPOSE_PROJECT to a disposable stack name}
ENV_FILE=${PRINTHUB_ENV_FILE:-ci/.env.ci}

if [ "$PROJECT" = printhub ]; then
  echo 'printhub is the working site. Choose another project name.' >&2
  exit 2
fi
if [ ! -f "$ENV_FILE" ]; then
  node ci/create-env.mjs "$ENV_FILE"
fi

compose() {
  docker compose -p "$PROJECT" --env-file "$ENV_FILE" -f compose.yaml -f ci/compose.ci.yaml "$@"
}

compose up -d --no-build --wait app
compose up -d --no-build --wait app-second proxy mailpit notifications notifications-second
compose --profile demo run --rm demo-import
compose ps
