#!/bin/sh
# Starts a finished AppImage on current distributions, checks its window and closes it.
# Needs Docker, Xvfb, openbox and wmctrl: sh scripts/start-appimage.sh <file> [image...]
set -eu

file=$(realpath "$1")
shift
# Fedora deletes old images from quay.io within days, so a pinned one comes from the official images.
[ $# -gt 0 ] || set -- \
  public.ecr.aws/docker/library/debian:13@sha256:db311a288aef4e4e0a3c2c1de9a948150774c7a16ac449fc117c899faff8902c \
  public.ecr.aws/docker/library/fedora:45@sha256:a7d72ba2745b100a3351087472e5ee7b2450af7cf331e7673007e3817612839c \
  quay.io/almalinuxorg/almalinux:10@sha256:498b0b31dab82c3be22ac50efb8bf865adce85576495da20de8cedc48b29eec6
for tool in docker Xvfb openbox wmctrl; do
  command -v "$tool" >/dev/null || { echo "error: $tool is required"; exit 1; }
done

app_id=com.devsolux.iptv
work=$(mktemp -d)
trap 'docker rm -f $(cat "$work"/*.container 2>/dev/null) >/dev/null 2>&1 || :
  kill $(cat "$work"/*.pid 2>/dev/null) 2>/dev/null || :
  rm -rf "$work"' EXIT

window() { wmctrl -lx 2>/dev/null | awk -v id="$app_id" 'index($3, id) { print $1; exit }'; }

# A registry refuses too many requests at once: one image after the other, and again after a pause.
# If that does not help, "docker run" tries it once more and reports the reason.
pull() {
  for pause in 5 15 45; do
    if docker pull -q "$1" >/dev/null; then return; fi
    sleep "$pause"
  done
}

# Every distribution gets its own display, so that they can run at the same time.
start() {
  Xvfb -displayfd 3 -screen 0 1280x800x24 -ac -nolisten tcp 3>"$2.display" 2>/dev/null &
  echo $! >"$2.pid"
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ -s "$2.display" ] || sleep 1; done
  DISPLAY=:$(cat "$2.display")
  export DISPLAY
  openbox >/dev/null 2>&1 &
  echo $! >>"$2.pid"
  # The system brings only glibc, the graphics drivers and a font. Containers have no FUSE.
  docker run -d --shm-size 256m -e DISPLAY -e SETUP \
    -v "${X11_SOCKETS:-/tmp/.X11-unix}:/tmp/.X11-unix" -v "$file:/package.AppImage:ro" \
    "$1" sh -euc "$inside" >"$2.container"
  container=$(cat "$2.container")
  for _ in $(seq 150); do
    [ -z "$(window)" ] || break
    [ "$(docker inspect -f '{{.State.Running}}' "$container")" = true ] || break
    sleep 2
  done
  sleep 10
  id=$(window)
  if [ -z "$id" ]; then
    docker logs "$container"
    echo "error: no window with the ID $app_id"
    return 1
  fi
  # The page runs in a process of its own. A missing library ends that one first.
  docker exec "$container" sh -c 'grep -qsz "[W]ebKitWebProcess" /proc/[0-9]*/cmdline' || {
    docker logs "$container"
    echo 'error: the window is open, but its page does not run'
    return 1
  }
  wmctrl -i -c "$id"
  code=$(timeout 30 docker wait "$container") || code='no end'
  docker logs "$container"
  [ "$code" = 0 ] || { echo "error: closing the window ended the app with $code"; return 1; }
  echo "started, showed its window and ended cleanly"
}
inside='
  if command -v apt-get >/dev/null; then
    apt-get update && apt-get install -y --no-install-recommends \
      libegl1 libgl1 libgbm1 libx11-xcb1 fonts-dejavu-core
  else
    dnf install -y mesa-libEGL mesa-libGL mesa-libgbm libX11-xcb dejavu-sans-fonts
  fi >/tmp/setup.log 2>&1 || { cat /tmp/setup.log; exit 1; }
  install -m 755 /package.AppImage /tmp/package.AppImage
  HOME=$(mktemp -d)
  export HOME
  exec /tmp/package.AppImage --appimage-extract-and-run'

failed=0
number=0
jobs=
for image in "$@"; do
  number=$((number + 1))
  pull "$image"
  start "$image" "$work/$number" >"$work/$number.log" 2>&1 &
  jobs="$jobs $!"
done
number=0
for job in $jobs; do
  number=$((number + 1))
  wait "$job" || failed=1
  echo "== $1"
  cat "$work/$number.log"
  shift
done
exit "$failed"
