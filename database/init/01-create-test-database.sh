#!/bin/sh
set -eu

createdb --owner="$POSTGRES_USER" "${POSTGRES_DB}_test"
