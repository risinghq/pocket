#!/bin/sh
# Sets the emulator's clock to the morning of seed.sql and fills the app's
# database with its events. scripts/screenshots.sh puts the clock back.
set -eu

flows=$(cd "$(dirname "$0")" && pwd)
. "$flows/../../../../scripts/target.sh"
app=com.risinghq.agenda
database="/data/data/$app/files/SQLite/agenda.db"

# The first start creates the database.
"$adb" shell pm grant "$app" android.permission.POST_NOTIFICATIONS
"$adb" shell am start -W -n "$app/.MainActivity"
until "$adb" shell sqlite3 "$database" "'SELECT count(*) FROM calendars'" 2>/dev/null; do sleep 1; done

"$adb" shell am force-stop "$app"
"$adb" shell date 082609412026.00
"$adb" shell sqlite3 "$database" <"$flows/seed.sql"
