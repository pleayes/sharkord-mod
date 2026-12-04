#!/bin/sh
set -e

# must resolve the same directory the server does (helpers/paths.ts)
DATA_DIR="${SHARKORD_DATA_PATH:-/home/bun/.config/sharkord}"

ensure_data_dirs() {
  mkdir -p \
    "$DATA_DIR" \
    "$DATA_DIR/public/cosmetics/avatars" \
    "$DATA_DIR/public/cosmetics/effects" \
    "$DATA_DIR/public/cosmetics/nameplates" \
    "$DATA_DIR/public/cosmetics/badges"
}

# if we're already running as non-root (e.g. K8s securityContext, Podman rootless),
# just ensure the data directory exists and run the binary directly.
if [ "$(id -u)" -ne 0 ]; then
  ensure_data_dirs
  exec /sharkord
fi

# running as root: optionally remap the bun user's UID/GID via PUID/PGID env vars
if [ -n "$PUID" ] && [ -n "$PGID" ]; then
  echo "Setting bun user to UID=$PUID GID=$PGID"

  if [ "$(getent group bun | cut -d: -f3)" != "$PGID" ]; then
    groupmod -o -g "$PGID" bun
  fi

  if [ "$(id -u bun)" != "$PUID" ]; then
    usermod -o -u "$PUID" bun
  fi
fi

# ensure the data directory and cosmetics subdirectories exist and are owned by the bun user
ensure_data_dirs
chown -R bun:bun /home/bun/.config "$DATA_DIR"

# drop privileges and exec the binary
exec su -s /bin/sh bun -c "exec /sharkord"
