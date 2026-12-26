#!/bin/sh
# Runs the Maestro flows on the started emulator, then checks that a reminder
# the flows set reached the alarm manager.
set -eu

app=com.risinghq.agenda
adb="$ANDROID_HOME/platform-tools/adb"

"$adb" install -r android/app/build/outputs/apk/release/app-release.apk

# Android 14 denies exact alarms to a new install and the app would open the
# settings screen to ask, which a flow cannot answer.
"$adb" shell appops set "$app" SCHEDULE_EXACT_ALARM allow

# The flow clears the app's data when it starts, so each try begins the same.
../../scripts/flow.sh .maestro

alarms=$("$adb" shell dumpsys alarm | grep -c "$app" || true)
echo "$alarms alarm lines for $app"
test "$alarms" -gt 0
