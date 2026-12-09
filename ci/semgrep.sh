#!/bin/sh
set -eu

RULES=${1:?Usage: ci/semgrep.sh RULES_DIRECTORY}
IMAGE=${SEMGREP_IMAGE:-semgrep/semgrep:1.188.0@sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8}

docker run --rm -v "$PWD:/src:ro" -v "$RULES:/rules:ro" -w /src "$IMAGE" \
  semgrep scan --metrics=off --disable-version-check --error --no-git-ignore \
  --config /rules/javascript/lang/security \
  --config /rules/javascript/browser/security \
  --config /rules/javascript/node-crypto/security \
  --config /rules/javascript/jsonwebtoken/security \
  --config /rules/typescript/react/security \
  --config /rules/typescript/lang/security \
  --config /rules/dockerfile/security \
  --config /rules/yaml/github-actions/security \
  --config .semgrep \
  --exclude e2e/support/pdf.js \
  src docker scripts ci e2e/support e2e/tests e2e/proxy Dockerfile compose.yaml .github
