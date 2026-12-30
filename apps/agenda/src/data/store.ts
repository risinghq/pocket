import {
  prepareDatabase,
  readSettings,
  writeSettings,
  type Database,
  type SqlValue,
} from '@rising/store';
import { fromUtcDay, toUtcDay } from '../calendar/dates';
import {
  isPhoneCalendar,
  type Calendar,
  type CalendarEvent,
  type EventDraft,
  type EventKind,
  type Every,
  type Mark,
  type OccurrenceMark,
  type Settings,
  type Showing,
  type StoredAgenda,
} from '../calendar/model';

export const defaultSettings: Settings = {
  weekStart: 1,
  exactAlarmsAsked: false,
  notificationsAsked: false,
  onboarded: false,
  calendarsChosen: false,
  fullWeek: false,
  phoneCalendarShow: {},
  editablePhoneCalendars: [],
  newEventsIn: null,
};

// Each entry moves the schema one version forward. Append; never edit an entry
// that has shipped, because installed databases have already run it.
export const migrations: readonly string[] = [
  `
  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE calendars (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    tone TEXT NOT NULL,
    position INTEGER NOT NULL,
    hidden INTEGER NOT NULL DEFAULT 0
  );

  -- An all-day event stores its dates as UTC midnights, so it keeps them when
  -- the phone changes time zone.
  CREATE TABLE events (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('event', 'task', 'birthday')),
    title TEXT NOT NULL,
    calendar_id TEXT NOT NULL REFERENCES calendars (id),
    start_at INTEGER NOT NULL,
    end_at INTEGER NOT NULL CHECK (end_at >= start_at),
    all_day INTEGER NOT NULL,
    every TEXT CHECK (every IN ('day', 'week', 'month', 'year')),
    every_interval INTEGER NOT NULL DEFAULT 1 CHECK (every_interval > 0),
    every_count INTEGER CHECK (every_count > 0),
    reminder INTEGER,
    location TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    guests TEXT NOT NULL DEFAULT '[]'
  );

  CREATE TABLE occurrence_marks (
    event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    occurrence INTEGER NOT NULL,
    mark TEXT NOT NULL CHECK (mark IN ('done', 'skipped')),
    PRIMARY KEY (event_id, occurrence)
  );

  INSERT INTO calendars (id, name, tone, position) VALUES
    ('personal', 'Personal', 'blue', 0),
    ('work', 'Trabajo', 'lavender', 1),
    ('family', 'Familia', 'green', 2),
    ('health', 'Salud', 'red', 3);
  `,
  `ALTER TABLE events ADD COLUMN zone TEXT;`,
  `
  ALTER TABLE events ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE events ADD COLUMN busy INTEGER NOT NULL DEFAULT 1;
  `,
  `ALTER TABLE events ADD COLUMN short_name TEXT NOT NULL DEFAULT '';`,
  `
  ALTER TABLE events ADD COLUMN every_weekdays TEXT NOT NULL DEFAULT '[]';
  -- A date, kept as its UTC midnight.
  ALTER TABLE events ADD COLUMN every_until INTEGER;
  `,
  `
  ALTER TABLE events ADD COLUMN reminders TEXT NOT NULL DEFAULT '[]';
  UPDATE events SET reminders = json_array(reminder) WHERE reminder IS NOT NULL;
  ALTER TABLE events DROP COLUMN reminder;
  `,
  `
  ALTER TABLE calendars ADD COLUMN show TEXT NOT NULL DEFAULT 'always'
    CHECK (show IN ('always', 'asked', 'never'));
  UPDATE calendars SET show = 'never' WHERE hidden = 1;
  ALTER TABLE calendars DROP COLUMN hidden;

  INSERT INTO settings (key, value)
  SELECT 'phoneCalendarShow', json_group_object(turned_off.value, 'never')
  FROM settings, json_each(settings.value) AS turned_off
  WHERE settings.key = 'hiddenPhoneCalendars';
  DELETE FROM settings WHERE key = 'hiddenPhoneCalendars';
  `,
];

interface EventRow {
  id: string;
  kind: EventKind;
  title: string;
  short_name: string;
  calendar_id: string;
  start_at: number;
  end_at: number;
  all_day: number;
  zone: string | null;
  every: Every | null;
  every_interval: number;
  every_weekdays: string;
  every_count: number | null;
  every_until: number | null;
  reminders: string;
  location: string;
  link: string;
  notes: string;
  guests: string;
  attachments: string;
  busy: number;
}

function eventOf(row: EventRow): CalendarEvent {
  const allDay = row.all_day === 1;

  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    shortName: row.short_name,
    calendarId: row.calendar_id,
    start: allDay ? fromUtcDay(row.start_at) : row.start_at,
    end: allDay ? fromUtcDay(row.end_at) : row.end_at,
    allDay,
    zone: row.zone,
    repeat: row.every && {
      every: row.every,
      interval: row.every_interval,
      weekdays: JSON.parse(row.every_weekdays),
      count: row.every_count,
      until: row.every_until === null ? null : fromUtcDay(row.every_until),
    },
    reminders: JSON.parse(row.reminders),
    location: row.location,
    link: row.link,
    notes: row.notes,
    guests: JSON.parse(row.guests),
    attachments: JSON.parse(row.attachments),
    busy: row.busy === 1,
  };
}

function columnsOf(event: EventDraft): Record<Exclude<keyof EventRow, 'id'>, SqlValue> {
  const until = event.repeat?.until ?? null;

  return {
    kind: event.kind,
    title: event.title,
    short_name: event.shortName,
    calendar_id: event.calendarId,
    start_at: event.allDay ? toUtcDay(event.start) : event.start,
    end_at: event.allDay ? toUtcDay(event.end) : event.end,
    all_day: event.allDay ? 1 : 0,
    zone: event.zone,
    every: event.repeat?.every ?? null,
    every_interval: event.repeat?.interval ?? 1,
    every_weekdays: JSON.stringify(event.repeat?.weekdays ?? []),
    every_count: event.repeat?.count ?? null,
    every_until: until === null ? null : toUtcDay(until),
    reminders: JSON.stringify(event.reminders),
    location: event.location,
    link: event.link,
    notes: event.notes,
    guests: JSON.stringify(event.guests),
    attachments: JSON.stringify(event.attachments),
    busy: event.busy ? 1 : 0,
  };
}

export type CalendarDraft = Pick<Calendar, 'name' | 'tone'>;

export interface StoreOptions {
  newId: () => string;
  now?: () => number;
}

export async function openStore(db: Database, { newId, now = Date.now }: StoreOptions) {
  await prepareDatabase(db, migrations);

  async function load(): Promise<StoredAgenda> {
    const calendars = await db.getAllAsync<Calendar>(
      'SELECT id, name, tone, position, show FROM calendars ORDER BY position, id',
      []
    );
    const events = await db.getAllAsync<EventRow>('SELECT * FROM events ORDER BY start_at, id', []);
    const marks = await db.getAllAsync<OccurrenceMark>(
      'SELECT event_id AS eventId, occurrence AS "index", mark FROM occurrence_marks',
      []
    );

    return {
      calendars,
      events: events.map(eventOf),
      marks,
      settings: await readSettings(db, defaultSettings),
    };
  }

  async function insert(
    table: 'calendars' | 'events' | 'occurrence_marks',
    row: Record<string, SqlValue>
  ): Promise<void> {
    const names = Object.keys(row);

    await db.runAsync(
      `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
      Object.values(row)
    );
  }

  async function addEvent(draft: EventDraft): Promise<string> {
    const id = newId();
    await insert('events', { id, ...columnsOf(draft) });

    return id;
  }

  /**
   * Puts another agenda in place of everything stored. Of its settings only the
   * start of the week comes along: the others are about the phone it was on.
   */
  async function replaceAll({ calendars, events, marks, settings }: StoredAgenda): Promise<void> {
    /* oxlint-disable no-await-in-loop -- the writes share one transaction. */
    await db.withTransactionAsync(async () => {
      await db.execAsync('DELETE FROM events; DELETE FROM calendars;');

      for (const { id, name, tone, position, show } of calendars) {
        await insert('calendars', { id, name, tone, position, show });
      }
      for (const event of events) {
        await insert('events', { id: event.id, ...columnsOf(event) });
      }
      for (const { eventId, index, mark } of marks) {
        await insert('occurrence_marks', { event_id: eventId, occurrence: index, mark });
      }
    });
    /* oxlint-enable no-await-in-loop */

    await updateSettings({ weekStart: settings.weekStart });
  }

  /** Leaves one occurrence of a series, which becomes number 0. */
  async function keepOnly(id: string, index: number): Promise<void> {
    await db.runAsync('DELETE FROM occurrence_marks WHERE event_id = ? AND occurrence IS NOT ?', [
      id,
      index,
    ]);
    await db.runAsync('UPDATE occurrence_marks SET occurrence = 0 WHERE event_id = ?', [id]);
  }

  /**
   * Changes the whole series. A new rhythm renumbers it, so marks past the first
   * no longer apply. When the repeat ends, occurrence `index` is the one that
   * stays. Only a task can be done.
   */
  async function updateEvent(id: string, draft: EventDraft, index = 0): Promise<void> {
    const columns = columnsOf(draft);

    await db.withTransactionAsync(async () => {
      if (!draft.repeat) await keepOnly(id, index);
      if (draft.kind !== 'task') {
        await db.runAsync("DELETE FROM occurrence_marks WHERE event_id = ? AND mark = 'done'", [
          id,
        ]);
      }

      await db.runAsync(
        `DELETE FROM occurrence_marks WHERE event_id = ? AND occurrence > 0 AND EXISTS (
           SELECT 1 FROM events WHERE id = ? AND (
             every IS NOT ? OR every_interval IS NOT ?
             OR json_array_length(every_weekdays) IS NOT json_array_length(?)
           )
         )`,
        [id, id, columns.every, columns.every_interval, columns.every_weekdays]
      );
      await db.runAsync(
        `UPDATE events SET ${Object.keys(columns)
          .map((name) => `${name} = ?`)
          .join(', ')} WHERE id = ?`,
        [...Object.values(columns), id]
      );
    });
  }

  async function deleteEvent(id: string): Promise<void> {
    await db.runAsync('DELETE FROM events WHERE id = ?', [id]);
  }

  /** Ends a series before occurrence `index`, which is not the first. A single one left does not repeat. */
  async function cutSeries(id: string, index: number): Promise<void> {
    await db.runAsync('DELETE FROM occurrence_marks WHERE event_id = ? AND occurrence >= ?', [
      id,
      index,
    ]);
    await db.runAsync(
      `UPDATE events SET every = iif(? > 1, every, NULL), every_count = iif(? > 1, ?, NULL),
         every_weekdays = iif(? > 1, every_weekdays, '[]'), every_until = NULL
       WHERE id = ?`,
      [index, index, index, index, id]
    );
  }

  async function endSeries(id: string, index: number): Promise<void> {
    await db.withTransactionAsync(() => cutSeries(id, index));
  }

  /** Puts `draft` in the place of one occurrence, as an event of its own. */
  async function detachOccurrence(id: string, index: number, draft: EventDraft): Promise<void> {
    await db.withTransactionAsync(async () => {
      const detachedId = await addEvent({ ...draft, repeat: null });

      if (draft.kind === 'task') {
        await db.runAsync(
          `INSERT INTO occurrence_marks (event_id, occurrence, mark)
           SELECT ?, 0, mark FROM occurrence_marks WHERE event_id = ? AND occurrence = ?`,
          [detachedId, id, index]
        );
      }
      await markOccurrence(id, index, 'skipped');
    });
  }

  /**
   * Ends a series before occurrence `index` and goes on with `draft` from there.
   * The marks of the days that follow go along when the rhythm stays.
   */
  async function splitSeries(id: string, index: number, draft: EventDraft): Promise<void> {
    const { every, every_interval: interval, every_weekdays: weekdays } = columnsOf(draft);
    const kept = draft.kind === 'task' ? 1 : 0;

    await db.withTransactionAsync(async () => {
      const followingId = await addEvent(draft);

      await db.runAsync(
        `INSERT INTO occurrence_marks (event_id, occurrence, mark)
         SELECT ?, occurrence - ?, mark FROM occurrence_marks
         WHERE event_id = ? AND occurrence >= ? AND (mark = 'skipped' OR ?) AND (
           occurrence = ? OR EXISTS (
             SELECT 1 FROM events WHERE id = ? AND every IS ? AND every_interval IS ?
               AND json_array_length(every_weekdays) IS json_array_length(?)
           )
         )`,
        [followingId, index, id, index, kept, index, id, every, interval, weekdays]
      );
      await cutSeries(id, index);
    });
  }

  /** Marks one occurrence, or clears its mark with null. */
  async function markOccurrence(eventId: string, index: number, mark: Mark | null): Promise<void> {
    if (mark === null) {
      await db.runAsync('DELETE FROM occurrence_marks WHERE event_id = ? AND occurrence = ?', [
        eventId,
        index,
      ]);
      return;
    }

    await db.runAsync(
      `INSERT INTO occurrence_marks (event_id, occurrence, mark) VALUES (?, ?, ?)
       ON CONFLICT (event_id, occurrence) DO UPDATE SET mark = excluded.mark`,
      [eventId, index, mark]
    );
  }

  async function addCalendar({ name, tone }: CalendarDraft): Promise<string> {
    const id = newId();

    await db.runAsync(
      `INSERT INTO calendars (id, name, tone, position)
       SELECT ?, ?, ?, ifnull(max(position), -1) + 1 FROM calendars`,
      [id, name, tone]
    );

    return id;
  }

  async function updateCalendar(id: string, { name, tone }: CalendarDraft): Promise<void> {
    await db.runAsync('UPDATE calendars SET name = ?, tone = ? WHERE id = ?', [name, tone, id]);
  }

  /** Changes where calendars show, agenda's own and the phone's, by id. */
  async function showCalendars(changes: Readonly<Record<string, Showing>>): Promise<void> {
    const entries = Object.entries(changes);
    const ofPhone = entries.filter(([id]) => isPhoneCalendar(id));

    await db.withTransactionAsync(async () => {
      for (const [id, show] of entries) {
        // oxlint-disable-next-line no-await-in-loop -- the writes share one transaction.
        await db.runAsync('UPDATE calendars SET show = ? WHERE id = ?', [show, id]);
      }
    });
    if (ofPhone.length === 0) return;

    const { phoneCalendarShow } = await readSettings(db, defaultSettings);
    await updateSettings({
      phoneCalendarShow: { ...phoneCalendarShow, ...Object.fromEntries(ofPhone) },
    });
  }

  /** Moves the calendar's events to `heirId` and deletes it. */
  async function deleteCalendar(id: string, heirId: string): Promise<void> {
    if (id === heirId) throw new Error('A calendar cannot inherit its own events.');

    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE events SET calendar_id = ? WHERE calendar_id = ?', [heirId, id]);
      await db.runAsync('DELETE FROM calendars WHERE id = ?', [id]);
    });
  }

  async function updateSettings(change: Partial<Settings>): Promise<void> {
    await writeSettings(db, change);
  }

  return {
    now,
    load,
    replaceAll,
    addEvent,
    updateEvent,
    deleteEvent,
    endSeries,
    detachOccurrence,
    splitSeries,
    markOccurrence,
    addCalendar,
    updateCalendar,
    showCalendars,
    deleteCalendar,
    updateSettings,
  };
}

export type Store = Awaited<ReturnType<typeof openStore>>;
