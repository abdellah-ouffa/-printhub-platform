#!/bin/sh
set -eu

TRIVY=${1:?Usage: ci/trivy.sh TRIVY_BINARY IMAGE_ARCHIVE SBOM_DIRECTORY}
ARCHIVE=${2:?Image archive required}
SBOM=${3:?SBOM directory required}

mkdir -p "$SBOM"
"$TRIVY" image --input "$ARCHIVE" --format cyclonedx --output "$SBOM/printhub-app.cdx.json"
"$TRIVY" image --input "$ARCHIVE" --scanners vuln,secret,misconfig \
  --severity HIGH,CRITICAL --ignorefile security/trivyignore.yaml --exit-code 1 --no-progress
