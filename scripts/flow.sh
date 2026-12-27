#!/bin/sh
# Runs one Maestro flow and runs it again, up to three tries, when it fails. A
# software-rendered emulator on a loaded host drops its adb connection for a
# moment, and Maestro fails the flow when that happens. Pass maestro test's
# arguments:
#
#   ./scripts/flow.sh -e SCHEME=dark apps/foco/.maestro/screenshots/capture.yaml
#
# Maestro does not read ANDROID_SERIAL and would pick any attached phone, so the
# script names the device.
set -u

. "$(dirname "$0")/target.sh"

for try in 1 2 3; do
  maestro --device "$ANDROID_SERIAL" test "$@" && exit 0
  echo "flow.sh: try $try failed" >&2
done
exit 1
