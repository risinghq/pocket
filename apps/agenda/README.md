# agenda

agenda is a personal calendar: events, tasks and birthdays by month, week or
day, kept on the phone with no account. It runs on iOS and Android, and its
interface is in Spanish.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/mes-dark.png">
    <img src="docs/screenshots/mes-light.png" alt="The month, with the next events above it" width="250">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/semana-dark.png">
    <img src="docs/screenshots/semana-light.png" alt="The week, with each event at its hour" width="250">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/evento-dark.png">
    <img src="docs/screenshots/evento-light.png" alt="An event, with its time, calendar, call and guests" width="250">
  </picture>
</p>

## Run it

From the repository root, after the install in the
[root README](../../README.md#get-started):

```bash
bun run --cwd apps/agenda start
```

Scan the QR code with Expo Go, then tap **+** to add an event.

## Features

- **Mes, Semana, Día.** Swipe to the next or the previous one. Tap an empty hour
  to add an event there.
- **Move and resize.** In Semana and Día, hold an event to lift it. Drag it to
  another hour or day, or drag one of its ends to change how long it lasts.
- **Room for what happens.** Semana and Día draw long empty hours small, and Mes
  the weeks that have passed.
- **Short names.** Mes and Semana show an event by short words that fit. agenda
  makes them from the title, and you can write your own.
- **A color for each subject.** Events about the same thing share a color,
  whichever calendar they are in.
- **A short form.** A new event asks for its title, time, calendar, place and
  reminder. The rest waits under **Más opciones**.
- **Próximos.** Cards with what comes next, above the month.
- **Events, tasks and birthdays.** A task can be marked done. A birthday lasts
  the whole day and comes back every year.
- **Repeats.** Every so many days, weeks, months or years, or on the weekdays
  you choose. A repeat goes on without end, until a day or a number of times.
  Change or delete a single day, that day and the following, or the whole
  series.
- **Time zones.** Write an event in the time of another city. The form shows it
  in your time too, and it repeats at the same hour there all year.
- **Reminders.** One or several notifications for each event, from its start up
  to a day before, or a week before one that lasts all day. They arrive with the
  app closed. The form says so when the phone blocks them.
- **Calendars.** Turn each one on or off with its switch. Keep one **De
  consulta** to see it only when you ask for it.
- **The phone's calendars.** See the events of Google, Outlook and the other
  accounts on the phone next to your own, and change those of the calendars you
  allow. Expo Go does not have them: use a build.
- **A month you can read.** When there is too much to show, agenda picks the
  calendars to set aside: those that are not about your own time, such as the
  bookings of a room. You accept with one tap, and their switch brings them
  back.
- **One place for what is new.** Choose whether new events are saved in agenda
  or in a calendar of an account.
- **Search.** Find an event by its title, place or guest.
- **Guests.** Keep who is coming. Guests are names for you.
- **Video calls.** Keep the link of a call in its event, and join from there.
- **Invitations.** Send an event through WhatsApp, mail or another app, as a
  calendar file the other person adds to their own calendar. No answer comes
  back, and a later change is not sent on its own.
- **Files.** Attach documents and pictures to an event, and open them from it.
- **Busy or free.** An event that leaves you free is drawn as an outline.
- **Local only.** What you add lives in SQLite on the device.
- **Backup.** Save your events, calendars and files as one file, wherever you
  choose, and restore it on this phone or another. A restore replaces what
  agenda holds. No copy is made on its own.

## Documentation

- [Architecture](docs/architecture.md): the code map, how repeating events are
  stored and how reminders are scheduled.
- [The pocket manual](../../docs/README.md): running, testing and the shared
  packages.
