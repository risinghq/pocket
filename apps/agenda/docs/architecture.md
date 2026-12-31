# Architecture

agenda is one state-driven shell over `@rising/ui`, in its soft look,
`@rising/store` and `@rising/dates`. The whole calendar is read into memory from
a small SQLite store, every view derives the days it shows from it, and
reminders are local notifications the system holds.

```text
index.ts ─► App ─► AgendaProvider ─► Root ─┬─► Onboarding (until it is passed)
                     │      │               └─► Shell ─┬─► MonthScreen
                     │      │                          ├─► GridScreen (day and week)
                     │      │                          ├─► EventView ─► EventSheet
                     │      │                          ├─► SearchSheet
                     │      │                          └─► CalendarsSheet
                     │      └─ phone/ ─► expo-calendar, expo-notifications
                     └─ store.ts (expo-sqlite)
```

Its folders stand in [layers](../../../docs/architecture.md#layers) that lint
keeps in order.

## Code map

| Path                                                            | Owns                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [`src/App.tsx`](../src/App.tsx)                                 | Loads the fonts, opens the store and registers the notification channel.             |
| [`src/data/store.ts`](../src/data/store.ts)                     | The schema and every read and write of `agenda.db`.                                  |
| [`src/data/backup.ts`](../src/data/backup.ts)                   | What a backup file holds.                                                            |
| [`src/data/AgendaProvider.tsx`](../src/data/AgendaProvider.tsx) | The agenda in memory, through `useAgenda()`.                                         |
| [`src/data/actions.ts`](../src/data/actions.ts)                 | Every change of the agenda, kept in the store or in the phone's calendar.            |
| [`src/data/phoneView.ts`](../src/data/phoneView.ts)             | Joins what is stored with what the phone holds.                                      |
| [`src/calendar/model.ts`](../src/calendar/model.ts)             | The types: calendar, event, repeat, mark.                                            |
| [`src/calendar/occurrences.ts`](../src/calendar/occurrences.ts) | Turns events into the times they happen, and finds search results and reminders.     |
| [`src/calendar/overload.ts`](../src/calendar/overload.ts)       | When a month is too full to read, and which calendars to set aside.                  |
| [`src/calendar/repeat.ts`](../src/calendar/repeat.ts)           | The rhythm of a series: the day each occurrence falls on, and its weekdays.          |
| [`src/calendar/series.ts`](../src/calendar/series.ts)           | How far an edit of one occurrence reaches, and what it does to its series.           |
| [`src/calendar/zones.ts`](../src/calendar/zones.ts)             | What the clock of a time zone reads at a moment, and back.                           |
| [`src/calendar/invitation.ts`](../src/calendar/invitation.ts)   | Writes an event as an iCalendar file.                                                |
| [`src/calendar/columns.ts`](../src/calendar/columns.ts)         | Places overlapping events side by side.                                              |
| [`src/calendar/drag.ts`](../src/calendar/drag.ts)               | Where an event lands when it is dragged, whole or by one end.                        |
| [`src/calendar/weekPages.ts`](../src/calendar/weekPages.ts)     | The days Semana shows at once, and the page beside them.                             |
| [`src/calendar/routines.ts`](../src/calendar/routines.ts)       | Which events of a week are habits, and give way to the rest in Mes.                  |
| [`src/calendar/format.ts`](../src/calendar/format.ts)           | Every Spanish date, time and repeat label.                                           |
| [`src/calendar/shortName.ts`](../src/calendar/shortName.ts)     | The short word an event shows where its title does not fit.                          |
| [`src/calendar/subject.ts`](../src/calendar/subject.ts)         | The color of what an event is about.                                                 |
| [`src/calendar/details.ts`](../src/calendar/details.ts)         | The notes and the call of an event another app wrote.                                |
| [`src/phone/`](../src/phone)                                    | Reads and changes the phone's own calendars.                                         |
| [`src/phone/reminders.ts`](../src/phone/reminders.ts)           | Asks for permission and hands the next window of reminders to the system.            |
| [`modules/calendar-changes/`](../modules/calendar-changes)      | Hears from Android when a calendar of the phone changes.                             |
| [`modules/resting-frames/`](../modules/resting-frames)          | Lets React Native rest on Android while nothing moves.                               |
| [`src/files/`](../src/files)                                    | The files attached to events, and the invitations.                                   |
| [`src/Shell.tsx`](../src/Shell.tsx)                             | The view, the day in focus and the open sheet. Android back returns to Mes first.    |
| [`src/screens/`](../src/screens)                                | The welcome, Mes, the hour grid of Semana and Día, and search.                       |
| [`src/onboarding/`](../src/onboarding)                          | The steps of the welcome, one file each.                                             |
| [`src/event/`](../src/event)                                    | What an event says, and the way to change it.                                        |
| [`src/form/`](../src/form)                                      | The event sheet. [`fields.ts`](../src/form/fields.ts) holds the rules of its fields. |
| [`src/calendars/`](../src/calendars)                            | The sheet of the calendars, the settings and the backup.                             |
| [`scripts/icon.ts`](../scripts/icon.ts)                         | Draws the icon and splash images in `assets/`.                                       |

## What is in view

A month reads at a glance only while its days have room, so agenda keeps in view
what the person acts on. Each calendar has one of three values in `show`, set by
its switch in Calendarios and by **De consulta** in its own page:

- **`always`** (on). In every view.
- **`asked`** (off, marked De consulta). A calendar to look things up in, such
  as the timetable of a room. It stays out of Mes and of the next events. Día
  and Semana show it while its chip is on, and the chips start off with the app.
  Search finds its events and turns its chip on to open one.
- **`never`** (off). Nowhere, and not read from the phone.

Reminders of agenda's own events sound whatever the value.

[`overload.ts`](../src/calendar/overload.ts) calls a month too full when more
than two days a week, over the next four, hold more events than a day of Mes can
draw. It then names the calendars of the phone to keep for reference. How full a
calendar is does not decide it, since a full one can be the person's own
classes. It names those that are not about the person's own time: first the ones
they cannot change, then the ones with more hours than one person could attend,
such as the bookings of a team. It never names agenda's own or the main one of
an account. The welcome opens with that choice made, and Mes proposes it in a
card when a month fills up later. Nothing changes until the person accepts, the
card does not return once answered, and no calendar is deleted from an account.

A day of Mes has three places. One with more events shows two and a count, or
three and a count in the current week.
[`routines.ts`](../src/calendar/routines.ts) puts what happens on five or more
days of a week after the rest, so a daily habit does not take the place of what
is particular to a day. A name is one word: whole up to eight letters, then as
people say it short ("Cumple"), and cut only when neither fits. The weeks that
are over show dots, so today stays in sight. A tap on one shows its names, and
the next tap opens a day.

Semana shows Monday to Friday, so five columns have room for names.
[`weekPages.ts`](../src/calendar/weekPages.ts) gives Saturday and Sunday a page
of their own, two columns wide enough for whole titles. A swipe reaches it when
it holds an event in view and passes over it otherwise. A chip over the hours
says how many events wait there. With `fullWeek` set the seven days are one
page.

Día and the page of the weekend give overlapping events equal parts of the
width, with short names where a part is as thin as a day of Semana. A column of
Semana is too thin for parts: the event that starts first keeps its name, the
longest one when they start together, and each other one is a strip of its color
at its hours. A strip opens and lifts like any event.

An event takes the color of its subject, from
[`subject.ts`](../src/calendar/subject.ts): one calendar often holds everything
a person does, and its color would say nothing. An event of a calendar for
reference keeps the calendar's color, which sets it apart. The event's own view
names the calendar.

## The height of an hour

Día and Semana draw three or more empty hours in a row small, but for the hour
now and the one on each side of an event.
[`hourScale`](../src/components/hourScale.ts) is the only place that knows it:
it turns a minute into a height and back, for the lines, the events, the drags
and the taps. The heights change with the events, and the grid then keeps the
hour the person had scrolled to.

A tall event keeps its name in sight while its start is scrolled away, through
[`StickyLabel`](../src/components/StickyLabel.tsx).

## Repeating events

A series is one row: its first start and the `every_*` columns, which hold the
rhythm and where it ends. Its occurrences are computed for the days on screen
and never stored. Each has a number, counted from 0, and `occurrence_marks`
keeps what the person did to one of them by that number: `done` for a finished
task, `skipped` for a day removed from the series. The marks survive a change of
time and are dropped when the rhythm changes. When the repeat ends, the
occurrence the person opened is the one that stays.

A series by week can fall on several weekdays, and its first start is always one
of them. [`repeat.ts`](../src/calendar/repeat.ts) counts its occurrences day by
day within weeks that start on Monday, whatever the week on screen starts on.
Moving an occurrence to another weekday moves that weekday of the series. The
marks stay while the number of weekdays does, so a weekday moved past another
one can leave a mark on its neighbor.

The person chooses how far a change or a deletion reaches:

- **Only this day.** The occurrence is marked `skipped`, and a changed one
  becomes an event of its own. It is no longer tied to the series, so deleting
  the series leaves it. A change of the repeat itself does not offer this.
- **This day and the following.** The series ends before the occurrence, and a
  changed one goes on as a new series from there. The marks of the later days go
  with it when the rhythm stays.
- **The whole series.** `onSeries` in [`series.ts`](../src/calendar/series.ts)
  moves the first start so that the occurrence lands on the chosen date. In a
  series by month, a date the first month does not have, such as the 31st,
  becomes that month's last.

## Dragging

Holding an event of the hour grid lifts it: a copy with a handle on each end is
drawn over the columns, and the event stays faint in its place. The touch that
lifted it can go on as a drag. Times land on quarters of an hour, and each end
stays within its day. An event of the phone lifts only when agenda may change
it.

One responder on the grid, [`useEventDrag`](../src/components/useEventDrag.ts),
follows every drag. The event and its handles only name the part a touch began
on, so the drag goes on when the views under the finger change. Near the top or
bottom edge [`useEdgeScroll`](../src/components/useEdgeScroll.ts) scrolls the
grid, and the distance scrolled counts as distance dragged.

Letting go saves the event as the form would:
[`movedDraft`](../src/form/fields.ts) builds the same draft, and a series asks
how far the change reaches. The copy waits at the new time until the change is
saved or the question is closed.

## Time zones

A timed event stores the moments it starts and ends, and in `zone` the time zone
its clock is in. A new one takes the phone's. Its repeats keep the time of the
first on that clock, so a class at 9:00 in Madrid moves an hour in Lima when
Madrid changes its clock. An event from before zones existed has none and
follows the phone. Every view shows the phone's time.

An event that lasts all day has no zone. It is stored as UTC midnights, so it
keeps its dates when the phone changes time zone.

[`zones.ts`](../src/calendar/zones.ts) turns a moment into what a zone's clock
reads and back, with the offsets from `Intl`. It asks for them once for each
week, because each question is slow on a phone. The form edits what the clock of
the event's zone reads, so another zone keeps the hour the person chose.
[`cities.ts`](../src/calendar/cities.ts) names the zones by their cities in
Spanish; `Intl` has no such list.

## The phone's calendars

[`src/phone/`](../src/phone) reads the calendars the system keeps, such as those
of a Google account, once the person allows it. Nothing it reads is stored, and
agenda schedules no reminder for those events, since their own app gives it.

`agenda.phone` holds them apart from what agenda stores. `visibleEvents` puts
both together, so every view and the search show them. The system already gives
each time a repeating event happens, so these events never repeat here.

Only what is in use is read: the months near today and near the day in focus,
and only the calendars in view, with those for reference once they are asked
for. An open search reads a year back and a year ahead, for reference too.
[`phoneReader`](../src/phone/phoneReader.ts) keeps the months it has read, so
going to another one reads only what is missing.

[`openPhone`](../src/phone/openPhone.ts) opens with what the last use of agenda
read, which [`lastRead`](../src/phone/lastRead.ts) keeps in the cache each time
the person leaves. The first drawing then has every event without a wait. The
months near today are read again meanwhile, and agenda is drawn again only when
something changed. Without the permission to read, nothing kept is shown.

Two accounts can each have a calendar with the same name. Those show their
account after the name.

Another app can change the calendars at any time. On Android,
[`modules/calendar-changes`](../modules/calendar-changes) hears from the system
that they changed and tells agenda while it is in front, or on its next return.
Only then are the months in use read again, and the others let go. A return with
no change reads nothing. iOS has no such module, so there every return reads
them again. A change agenda makes puts only its own event in place. The setting
keeps only the calendars that are not in view, so a new account shows up on its
own.

[`writePhone.ts`](../src/phone/writePhone.ts) changes the calendars the person
picks, and none until then. The phone's own sync carries the change to the
account. agenda asks for the permission to write when the person picks the first
one.

A new event starts in the calendar kept in `newEventsIn`, which the welcome asks
for and the settings change. While that calendar is out of view or takes no
events, it starts in agenda's own.

- **One-off events only.** `expo-calendar` changes a whole series at once and
  loses the weekdays of its rule. An event of a series opens in the phone's app.
- **No guests.** agenda cannot tell them of a change, so an event with guests
  opens in the phone's app too. The guests are only known by asking for each
  event, so it is asked for when it opens and again before every change.
- **Only what changed.** An edit writes the parts that differ from the event as
  it was read. What agenda does not show stays as it was.
- **Only what the phone keeps.** `settle` leaves out the repeat, guests, call
  link, attachments and short name, and the form hides them. An event does not
  move between a calendar of agenda and one of the phone. A new one still can,
  so choosing a repeat for it moves it to agenda's first calendar, and the form
  says so beforehand.

## At rest

agenda is often open and still, so it should cost nothing then. React Native
asks Android for every frame, 60 times a second, even with nothing to draw.
[`modules/resting-frames`](../modules/resting-frames) stands between them. It
gives every frame while something happens and for a second after, then five a
second. A touch, a change from React or anything drawn in a window of the app
wakes it at once. A timer of JavaScript can therefore be up to 200 ms late at
rest. It needs Android 10, and older versions keep every frame.

## Attachments

An event lists its files in `attachments`: an id, a name and a type. The files
are copies in the app's documents, each in a folder named by its id, so a file
the person moves or deletes elsewhere stays with its event.
[`src/files/attachments.ts`](../src/files/attachments.ts) is the only module
that touches them.

A file is copied when it is picked, before the event is saved, and the days
split from a series list the same file. So nothing deletes a file along with an
event. Each start of the app deletes the folders no event lists.

## Backup

A backup is a SQLite file with the schema of `agenda.db` and one more table,
`backup_files`, with the content of every attachment.
[`backup.ts`](../src/data/backup.ts) writes and reads it, and
[`backupFile.ts`](../src/data/backupFile.ts) shares and picks the file. The
migrations bring an older backup up to date as they do the app's own database. A
backup from a later version is refused, and so is any file without agenda's
`application_id`.

Restoring replaces everything stored, in one transaction, after the person has
seen what the file holds. The attachments are written before it, so a failure
there leaves the events as they were. Of the settings only the start of the week
is restored. The others, such as which calendars of the phone are in view and
where new events go, belong to the phone they were set on.

## Invitations

An invitation is the saved event as an iCalendar file (`.ics`), handed to the
system's share sheet. agenda has no accounts and no server, so it learns nothing
of who opens it, and the file leaves out the guests, who have no address, and
the attachments.

[`invitation.ts`](../src/calendar/invitation.ts) writes the whole series as a
rule, with the skipped days left out. A day that was changed on its own is
another event, so it is sent on its own. Two rules keep the other calendar on
the same days as agenda:

- A repeating event gives its times on the clock of its zone, and describes five
  years of that clock's changes for an app that does not know the zone by name.
- A date some months do not have, such as the 31st, asks for the last of the
  dates the month has. iCalendar would skip the month.

## Reminders

The provider brings the pending reminders up to date whenever the agenda changes
and whenever the app comes to the foreground. Each one is a call to the system,
so only what changed is set or canceled. The first time after the app starts it
sets them all, because Android drops the alarms of an app stopped by force and
still lists them. It schedules the next ones that fit the system's limit: 60 on
iOS, which keeps at most 64 pending notifications, and 144 on Android. Android
14 and later hold back exact alarms, which keep a reminder on its minute. The
first event saved with a reminder opens the system's screen for them, once:
Android does not report a refusal.

The form says when the phone blocks notifications, and leads to where they are
turned on. It does so only once agenda has asked for them
(`notificationsAsked`), because Android can answer "denied" before the first
question.
