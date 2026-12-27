#!/bin/sh
# Installs the release APK of the app in the current directory and runs its
# Maestro flows. An app with more to prepare or check has its own e2e.sh.
set -eu

scripts=$(dirname "$0")
. "$scripts/target.sh"

"$adb" install -r android/app/build/outputs/apk/release/app-release.apk
"$scripts/flow.sh" .maestro
