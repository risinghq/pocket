#!/bin/sh
# Drives a real Android phone: pair over Wi-Fi, install an APK and run the
# segment app's all-model benchmark, then print the timings.
#
#   ./scripts/device.sh pair HOST:PORT CODE   pair over Wi-Fi debugging
#   ./scripts/device.sh connect HOST:PORT     connect after pairing
#   ./scripts/device.sh devices               list what adb sees
#   ./scripts/device.sh bench [APK]           install APK if given, run, report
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

case "${1:-}" in
  pair) adb pair "$2" "$3" ;;
  connect) adb connect "$2" ;;
  devices) adb devices -l ;;
  bench) shift; bench "$@" ;;
  *)
    sed -n '2,12p' "$0" >&2
    exit 2
    ;;
esac
