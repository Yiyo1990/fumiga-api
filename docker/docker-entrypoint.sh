#!/bin/sh
set -eu

signature_dir="${SIGNATURE_STORAGE_DIR:-/app/storage/firmas}"
mkdir -p "$signature_dir"

if [ "$(id -u)" = "0" ]; then
  chown -R nestjs:nodejs "$signature_dir"
  exec runuser --user nestjs -- "$@"
fi

exec "$@"
