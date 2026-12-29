import { afterEach, describe, expect, it } from '@jest/globals';
import { prepareDatabase } from '@rising/store';
import { memoryDatabase } from '@rising/store/testing';
import type { EventDraft } from '../src/calendar/model';
import { repeating } from '../src/calendar/repeat';
import { migrations, openStore } from '../src/data/store';

function openOn(db = memoryDatabase()) {
  let next = 0;
  return openStore(db, { newId: () => `id-${++next}` });
}

const meeting: EventDraft = {
  kind: 'event',
  title: 'Reunión',
  shortName: 'Equipo',
  calendarId: 'work',
  start: new Date(2026, 7, 12, 15).getTime(),
  end: new Date(2026, 7, 12, 16).getTime(),
  allDay: false,
  zone: 'Europe/Madrid',
  repeat: repeating('week', { interval: 2, weekdays: [1, 3], count: 5 }),
  reminders: [10, 1440],
  location: 'Oficina',
  link: 'https://meet.example/abc',
  notes: 'Llevar el informe',
  guests: ['Ana Ruiz', 'Luis Paz'],
  attachments: [{ id: 'a', name: 'Informe.pdf', type: 'application/pdf' }],
  busy: false,
};

describe('events', () => {
  it('come back whole after the database opens again', async () => {
    const db = memoryDatabase();
    const id = await (await openOn(db)).addEvent(meeting);

    const agenda = await (await openOn(db)).load();

    expect(agenda.events).toEqual([{ id, ...meeting }]);
    expect(agenda.calendars.map(({ name }) => name)).toEqual([
      'Personal',
      'Trabajo',
      'Familia',
      'Salud',
    ]);
  });

  it('keep their reminder from before an event could have several', async () => {
    const db = memoryDatabase();
    await prepareDatabase(db, migrations.slice(0, 5));
    await db.execAsync(`
      INSERT INTO events (id, kind, title, calendar_id, start_at, end_at, all_day, reminder)
      VALUES ('a', 'event', 'Reunión', 'work', 0, 1, 0, 30),
        ('b', 'event', 'Reunión', 'work', 0, 1, 0, NULL);
    `);

    const { events } = await (await openOn(db)).load();

    expect(events.map(({ id, reminders }) => [id, reminders])).toEqual([
      ['a', [30]],
      ['b', []],
    ]);
  });

  it('keep out of view the calendars that could once only be hidden', async () => {
    const db = memoryDatabase();
    await prepareDatabase(db, migrations.slice(0, 6));
    await db.execAsync(`
      UPDATE calendars SET hidden = 1 WHERE id = 'work';
      INSERT INTO settings (key, value) VALUES ('hiddenPhoneCalendars', '["phone:7","phone:8"]');
    `);

    const { calendars, settings } = await (await openOn(db)).load();

    expect(calendars.map(({ id, show }) => [id, show])).toEqual([
      ['personal', 'always'],
      ['work', 'never'],
      ['family', 'always'],
      ['health', 'always'],
    ]);
    expect(settings.phoneCalendarShow).toEqual({ 'phone:7': 'never', 'phone:8': 'never' });
  });

  it('keep the marks of a series until its rhythm changes', async () => {
    const store = await openOn();
    const chore: EventDraft = { ...meeting, kind: 'task' };
    const id = await store.addEvent(chore);
    await store.markOccurrence(id, 0, 'done');
    await store.markOccurrence(id, 2, 'skipped');

    await store.updateEvent(id, { ...chore, title: 'Comité' });
    expect((await store.load()).marks).toHaveLength(2);

    await store.updateEvent(id, { ...chore, repeat: repeating('week', { interval: 2 }) });
    expect((await store.load()).marks).toEqual([{ eventId: id, index: 0, mark: 'done' }]);
  });

  it('keep the mark of the occurrence that stays when the repeat ends', async () => {
    const store = await openOn();
    const chore: EventDraft = { ...meeting, kind: 'task' };
    const id = await store.addEvent(chore);
    await store.markOccurrence(id, 0, 'skipped');
    await store.markOccurrence(id, 3, 'done');

    await store.updateEvent(id, { ...chore, repeat: null }, 3);

    expect((await store.load()).marks).toEqual([{ eventId: id, index: 0, mark: 'done' }]);
  });

  it('are no longer done once they stop being tasks', async () => {
    const store = await openOn();
    const id = await store.addEvent({ ...meeting, kind: 'task' });
    await store.markOccurrence(id, 0, 'done');

    await store.updateEvent(id, meeting);

    expect((await store.load()).marks).toEqual([]);
  });

  it('leave a detached task done and its day out of the series', async () => {
    const store = await openOn();
    const chore: EventDraft = { ...meeting, kind: 'task' };
    const id = await store.addEvent(chore);
    await store.markOccurrence(id, 2, 'done');

    await store.detachOccurrence(id, 2, { ...chore, title: 'Comité' });

    const { events, marks } = await store.load();
    const detached = events.find(({ title }) => title === 'Comité')!;
    expect(detached.repeat).toBeNull();
    expect(marks).toHaveLength(2);
    expect(marks).toContainEqual({ eventId: id, index: 2, mark: 'skipped' });
    expect(marks).toContainEqual({ eventId: detached.id, index: 0, mark: 'done' });
  });

  it('take the later marks along when a series is split in the same rhythm', async () => {
    const store = await openOn();
    const id = await store.addEvent(meeting);
    await store.markOccurrence(id, 0, 'skipped');
    await store.markOccurrence(id, 3, 'skipped');

    await store.splitSeries(id, 2, { ...meeting, title: 'Comité' });

    const { events, marks } = await store.load();
    const rest = events.find(({ title }) => title === 'Comité')!;
    expect(events.find((event) => event.id === id)?.repeat?.count).toBe(2);
    expect(marks).toHaveLength(2);
    expect(marks).toContainEqual({ eventId: id, index: 0, mark: 'skipped' });
    expect(marks).toContainEqual({ eventId: rest.id, index: 1, mark: 'skipped' });
  });

  it('drop the later marks when a series is split into another rhythm', async () => {
    const store = await openOn();
    const id = await store.addEvent(meeting);
    await store.markOccurrence(id, 3, 'skipped');

    await store.splitSeries(id, 1, {
      ...meeting,
      repeat: repeating('day'),
    });

    const { events, marks } = await store.load();
    expect(events.find((event) => event.id === id)?.repeat).toBeNull();
    expect(marks).toEqual([]);
  });

  it('take their marks with them when deleted', async () => {
    const store = await openOn();
    const id = await store.addEvent(meeting);
    await store.markOccurrence(id, 1, 'skipped');

    await store.deleteEvent(id);

    expect(await store.load()).toMatchObject({ events: [], marks: [] });
  });
});

describe('an all-day event', () => {
  const zone = process.env.TZ;

  afterEach(() => {
    process.env.TZ = zone;
  });

  it('keeps its dates when the phone changes time zone', async () => {
    const store = await openOn();
    process.env.TZ = 'America/Lima';
    await store.addEvent({
      ...meeting,
      repeat: repeating('day', { until: new Date(2026, 7, 20).getTime() }),
      allDay: true,
      start: new Date(2026, 7, 12).getTime(),
      end: new Date(2026, 7, 13).getTime(),
    });

    process.env.TZ = 'Asia/Tokyo';
    const [event] = (await store.load()).events;

    expect(event).toMatchObject({
      start: new Date(2026, 7, 12).getTime(),
      end: new Date(2026, 7, 13).getTime(),
      repeat: { until: new Date(2026, 7, 20).getTime() },
    });
  });
});

describe('calendars', () => {
  it('go last when added, and leave their events to another when deleted', async () => {
    const store = await openOn();
    const id = await store.addCalendar({ name: 'Estudio', tone: 'orange' });
    await store.addEvent({ ...meeting, calendarId: id });
    expect((await store.load()).calendars.at(-1)).toMatchObject({ id, position: 4 });

    await store.deleteCalendar(id, 'personal');

    const agenda = await store.load();
    expect(agenda.calendars.map((calendar) => calendar.id)).not.toContain(id);
    expect(agenda.events).toMatchObject([{ calendarId: 'personal' }]);
  });
});
