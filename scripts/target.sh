# Names the device the scripts use. Source it: it sets `adb` and exports
# ANDROID_SERIAL, which adb reads and flow.sh passes to Maestro.
#
# A serial already set wins. Otherwise it is the one running emulator, never an
# attached phone: these scripts install apps, clear their data and move the
# clock.
adb="$ANDROID_HOME/platform-tools/adb"

if [ -z "${ANDROID_SERIAL:-}" ]; then
  ANDROID_SERIAL=$("$adb" devices | awk '
    $1 ~ /^emulator-/ && $2 == "device" { serial = $1; count += 1 }
    END { if (count == 1) print serial }')

  if [ -z "$ANDROID_SERIAL" ]; then
    echo 'Start one emulator with "bun run emulator", or set ANDROID_SERIAL to a device:' >&2
    "$adb" devices >&2
    exit 1
  fi
fi

export ANDROID_SERIAL
