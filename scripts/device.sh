#!/bin/sh
# Drives a real Android phone: pair over Wi-Fi, install an APK and run the
# segment app's all-model benchmark, then print the timings.
#
#   ./scripts/device.sh pair HOST:PORT CODE   pair over Wi-Fi debugging
#   ./scripts/device.sh connect HOST:PORT     connect after pairing
#   ./scripts/device.sh devices               list what adb sees
#   ./scripts/device.sh bench [APK]           install APK if given, run, report
#   ./scripts/device.sh push PHOTO...         copy photos to the phone for check
#   ./scripts/device.sh check [MODEL] [PHOTO] mask each photo, pull PNGs to $CHECK_OUT
#
# adb comes from PATH. On WSL, where a USB phone is visible only to Windows,
# it falls back to adb.exe from platform-tools under C:\Users\<you>\android.
# Results land in $BENCH_OUT (default: bench-<model>-<date>.jsonl here).
set -eu

PACKAGE=com.risinghq.segment
URL=segment://bench
TIMEOUT="${BENCH_TIMEOUT:-1800}"

find_adb() {
  if command -v adb >/dev/null 2>&1; then
    echo adb
    return
  fi
  for candidate in /mnt/c/Users/*/android/platform-tools/adb.exe; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return
    fi
  done
  printf '%s\n' 'device.sh: adb not found. Install platform-tools, or on WSL put them in C:\Users\<you>\android.' >&2
  exit 1
}

ADB=$(find_adb)
adb() { "$ADB" "$@"; }

# adb.exe reads Windows paths.
native_path() {
  case "$ADB" in
    *.exe) wslpath -w "$1" ;;
    *) echo "$1" ;;
  esac
}

# With several devices, adb needs -s. Take the only one, or fail with the list.
serial() {
  if [ -n "${ANDROID_SERIAL:-}" ]; then
    echo "$ANDROID_SERIAL"
    return
  fi
  devices=$(adb devices | tr -d '\r' | awk 'NR > 1 && $2 == "device" { print $1 }')
  count=$(printf '%s\n' "$devices" | grep -c . || true)
  if [ "$count" -ne 1 ]; then
    echo "device.sh: need exactly one authorized device, found $count:" >&2
    adb devices >&2
    exit 1
  fi
  printf '%s\n' "$devices"
}

bench() {
  apk="${1:-}"
  dev=$(serial)
  model=$(adb -s "$dev" shell getprop ro.product.model | tr -d '\r' | tr ' ' '_')
  out="${BENCH_OUT:-bench-$model-$(date +%Y%m%d-%H%M).jsonl}"

  if [ -n "$apk" ]; then
    echo "installing $apk"
    adb -s "$dev" install -r "$(native_path "$apk")"
  fi

  adb -s "$dev" shell am force-stop "$PACKAGE"
  adb -s "$dev" logcat -c
  adb -s "$dev" shell am start -a android.intent.action.VIEW -d "$URL" "$PACKAGE" >/dev/null
  echo "benchmark started on $model ($dev); waiting for it to finish (up to ${TIMEOUT}s)"

  waited=0
  while [ "$waited" -lt "$TIMEOUT" ]; do
    adb -s "$dev" logcat -d -s ReactNativeJS | tr -d '\r' | sed -n 's/.*SEGMENT_BENCH //p' >"$out"
    if grep -q '"done":true' "$out"; then
      break
    fi
    sleep 10
    waited=$((waited + 10))
  done

  if ! grep -q '"done":true' "$out"; then
    echo "device.sh: the benchmark did not finish; partial results are in $out" >&2
    exit 1
  fi

  {
    echo "device: $model, android $(adb -s "$dev" shell getprop ro.build.version.release | tr -d '\r')," \
      "$(adb -s "$dev" shell getprop ro.product.cpu.abi | tr -d '\r')"
    echo "$out"
  } >&2
  node "$(dirname "$0")/../apps/segment/scripts/report.mjs" "$out"
}

REMOTE=/sdcard/Android/data/$PACKAGE/files

# Expo's file module lets the app write only to files that already exist in
# external storage (it checks File.canWrite), so each output is created here,
# by the shell, and the app overwrites it. Keep the lists in step with
# candidates.ts and fixtures.ts.
prepare_outputs() {
  dev=$1
  model=$2
  photo=$3
  models="lraspp deeplab u2netp fastsam rfdetr"
  photos="cats room bear"
  pushed=$(adb -s "$dev" shell ls "$REMOTE/photos" 2>/dev/null | tr -d '\r' | sed 's/\.[^.]*$//')
  [ "$model" = all ] || models=$model
  if [ "$photo" = all ]; then photos="$photos $pushed"; else photos=$photo; fi
  adb -s "$dev" shell rm -rf "$REMOTE/out"
  adb -s "$dev" shell mkdir -p "$REMOTE/out"
  for m in $models; do
    for p in $photos; do
      adb -s "$dev" shell touch "$REMOTE/out/$m-$p.png"
    done
  done
}

# Runs models over photos on the phone and pulls each mask-over-photo PNG.
# Photos pushed to $REMOTE/photos are picked up by name without a rebuild.
check() {
  model="${1:-all}"
  photo="${2:-all}"
  dev=$(serial)
  dest="${CHECK_OUT:-check-$(date +%Y%m%d-%H%M%S)}"
  mkdir -p "$dest"

  adb -s "$dev" shell am force-stop "$PACKAGE"
  prepare_outputs "$dev" "$model" "$photo"
  adb -s "$dev" logcat -c
  adb -s "$dev" shell am start -a android.intent.action.VIEW \
    -d "'segment://check?model=$model&photo=$photo'" "$PACKAGE" >/dev/null

  log="$dest/check.jsonl"
  waited=0
  while [ "$waited" -lt "$TIMEOUT" ]; do
    adb -s "$dev" logcat -d -s ReactNativeJS | tr -d '\r' | sed -n 's/.*SEGMENT_CHECK //p' >"$log"
    if grep -q '"done":true' "$log"; then
      break
    fi
    sleep 5
    waited=$((waited + 5))
  done
  if ! grep -q '"done":true' "$log"; then
    echo "device.sh: the check did not finish; partial log is $log" >&2
    exit 1
  fi

  adb -s "$dev" pull "$REMOTE/out/." "$(native_path "$dest")" >/dev/null
  cat "$log" >&2
  ls "$dest"/*.png
}

# Copies photos to the phone so `check` can name them.
push() {
  dev=$(serial)
  adb -s "$dev" shell mkdir -p "$REMOTE/photos"
  for file in "$@"; do
    adb -s "$dev" push "$(native_path "$file")" "$REMOTE/photos/" >/dev/null
  done
}

case "${1:-}" in
  check) shift; check "$@" ;;
  push) shift; push "$@" ;;
  pair) adb pair "$2" "$3" ;;
  connect) adb connect "$2" ;;
  devices) adb devices -l ;;
  bench) shift; bench "$@" ;;
  *)
    sed -n '2,14p' "$0" >&2
    exit 2
    ;;
esac
