# Dates

`@rising/dates` holds the calendar math the apps share. It is plain TypeScript
with no dependencies.

## Periods

A `Period` is a week, month or year in local time, with an inclusive `start` and
an exclusive `end`. `periodOf(kind, date, weekStart)` finds the one around a
date, and `shiftPeriod` steps back or forward. `bucketsOf` splits a period into
a chart's bars: days for a week or month, months for a year.

Periods are built from calendar fields, never by adding milliseconds, so a day
is still a calendar day across a daylight-saving change. The tests run in
`America/New_York` to cross one.

## Repeats

`occurrenceAt(start, every, index)` is the time of occurrence number `index` of
something that repeats, built from calendar fields like a period. A monthly or
yearly repeat keeps the start's day of the month, or takes the last day of a
shorter month: one that starts on January 31 falls on February 28, then
March 31. `occurrencesDue` lists the occurrences due by a moment, and
`nextOccurrence` gives the first one after it
([`repeat.ts`](../packages/dates/src/repeat.ts)).
