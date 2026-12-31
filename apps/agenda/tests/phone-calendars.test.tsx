import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import * as Calendar from 'expo-calendar';
import { Alert } from 'react-native';
import { Shell } from '../src/Shell';
import { appGoes, type Recorder } from './native';
import { freshStore, renderWith } from './render';
import { now } from './samples';

const native = Calendar as unknown as Record<
  'getCalendarPermissions' | 'requestCalendarPermissions' | 'getCalendars' | 'listEvents',
  Recorder
>;
const getEvent = Calendar.ExpoCalendarEvent.get as unknown as Recorder;

const granted = { granted: true, canAskAgain: true };

const dentist = {
  id: '7',
  calendarId: 'google',
  title: 'Dentista',
  startDate: new Date(2026, 7, 27, 10),
  endDate: new Date(2026, 7, 27, 11),
  allDay: false,
  status: 'confirmed',
};

// iOS ends an all-day event on the last second of its last day.
const trip = {
  ...dentist,
  id: '8',
  title: 'Viaje',
  startDate: new Date(2026, 7, 28),
  endDate: new Date(2026, 7, 29, 23, 59, 59),
  allDay: true,
};

/** Answers as the system does: with the events that touch the span asked for. */
function phoneHolds(events: (typeof dentist)[]) {
  native.getCalendars.mockResolvedValue([{ id: 'google', title: 'Consultas', color: '#0B8043' }]);
  native.listEvents.mockImplementation(async (_ids: string[], from: Date, to: Date) =>
    events.filter(({ startDate, endDate }) => startDate < to && endDate > from)
  );
}

/** The spans of time agenda asked the system for, in order. */
function spansRead() {
  return native.listEvents.mock.calls.map(([, from, to]) => [from, to]);
}

function allow() {
  native.getCalendarPermissions.mockResolvedValue(granted);
  native.requestCalendarPermissions.mockResolvedValue(granted);
}

/** Uses agenda once while the phone holds `dentist`, then leaves and closes it. */
async function useOnce() {
  const { unmount } = await renderWith(await freshStore(now), <Shell />);
  await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' });

  await appGoes('background');
  await unmount();
}

describe("the phone's calendars", () => {
  beforeEach(() => {
    native.getCalendarPermissions.mockResolvedValue({ granted: false, canAskAgain: true });
    phoneHolds([dentist, trip]);
  });

  it('shows their events once allowed, and hides a calendar', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);
    expect(
      await screen.findByRole('button', { name: 'jue, 27 de agosto, sin eventos' })
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Calendarios' }));
    allow();
    await user.press(screen.getByRole('button', { name: 'Ver los calendarios del teléfono' }));

    const shown = await screen.findByRole('switch', { name: 'Consultas', checked: true });
    for (const day of ['jue, 27', 'vie, 28', 'sáb, 29']) {
      expect(
        screen.getByRole('button', {
          name: `${day} de agosto, 1 evento`,
          includeHiddenElements: true,
        })
      ).toBeOnTheScreen();
    }
    expect(
      screen.getByRole('button', {
        name: 'dom, 30 de agosto, sin eventos',
        includeHiddenElements: true,
      })
    ).toBeOnTheScreen();

    await user.press(shown);
    expect(
      await screen.findByRole('button', {
        name: 'jue, 27 de agosto, sin eventos',
        includeHiddenElements: true,
      })
    ).toBeOnTheScreen();
  });

  it('opens with the events of the last use, and shows what changed once it is read', async () => {
    allow();
    await useOnce();

    let endRead: (events: (typeof dentist)[]) => void = jest.fn();
    native.listEvents.mockReturnValue(
      new Promise((resolve) => {
        endRead = resolve;
      })
    );
    await renderWith(await freshStore(now), <Shell />);
    expect(screen.getByRole('button', { name: 'jue, 27 de agosto, 1 evento' })).toBeOnTheScreen();

    endRead([]);
    expect(
      await screen.findByRole('button', { name: 'jue, 27 de agosto, sin eventos' })
    ).toBeOnTheScreen();
  });

  it('shows nothing of the last use once the permission is taken back', async () => {
    allow();
    await useOnce();

    native.getCalendarPermissions.mockResolvedValue({ granted: false, canAskAgain: true });
    await renderWith(await freshStore(now), <Shell />);

    expect(
      screen.getByRole('button', { name: 'jue, 27 de agosto, sin eventos' })
    ).toBeOnTheScreen();
  });

  it('names the account of calendars that share a name', async () => {
    const user = userEvent.setup();
    allow();
    native.getCalendars.mockResolvedValue([
      { id: 'home', title: 'Principal', color: '#0B8043', source: { name: 'casa@example.com' } },
      { id: 'work', title: 'Principal', color: '#0B8043', source: { name: 'oficina@example.com' } },
      { id: 'google', title: 'Consultas', color: '#0B8043', source: { name: 'casa@example.com' } },
    ]);
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Calendarios' }));

    expect(await screen.findByText('Principal (casa@example.com)')).toBeOnTheScreen();
    expect(screen.getByText('Principal (oficina@example.com)')).toBeOnTheScreen();
    expect(screen.getByText('Consultas')).toBeOnTheScreen();
  });

  it("opens an event in the phone's calendar app", async () => {
    const user = userEvent.setup();
    const openInCalendar = jest.fn(async () => {});
    getEvent.mockResolvedValue({ openInCalendar });
    allow();
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' }));
    await user.press(screen.getByRole('button', { name: /^Dentista/ }));
    expect(openInCalendar).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Abrir en la app de calendario' }));

    expect(getEvent).toHaveBeenCalledWith('7');
    expect(openInCalendar).toHaveBeenCalled();
  });

  it('reads them again on return, when another app may have changed them', async () => {
    allow();
    phoneHolds([]);
    await renderWith(await freshStore(now), <Shell />);
    await screen.findByRole('button', { name: 'jue, 27 de agosto, sin eventos' });

    phoneHolds([dentist]);
    await appGoes('active');

    expect(
      await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' })
    ).toBeOnTheScreen();
  });

  it('reads the months near today, and a later one when the person goes there', async () => {
    const user = userEvent.setup();
    allow();
    native.listEvents.mockClear();
    await renderWith(await freshStore(now), <Shell />);
    await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' });

    expect(spansRead()).toEqual([[new Date(2026, 6, 1), new Date(2026, 10, 1)]]);

    await user.press(screen.getByRole('radio', { name: 'noviembre 2026' }));
    await waitFor(() =>
      expect(spansRead().slice(1)).toEqual([[new Date(2026, 10, 1), new Date(2027, 0, 1)]])
    );
  });

  it('reads the events of a calendar for reference once they are asked for', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.showCalendars({ 'phone:google': 'asked' });
    allow();
    native.listEvents.mockClear();
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('tab', { name: 'Semana' }));
    const chip = await screen.findByRole('checkbox', { name: 'Consultas' });
    expect(native.listEvents).not.toHaveBeenCalled();

    await user.press(chip);
    expect(await screen.findByRole('button', { name: /^Dentista/ })).toBeOnTheScreen();
  });

  it('finds an event of a calendar for reference and opens its day with it', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.showCalendars({ 'phone:google': 'asked' });
    allow();
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Buscar' }));
    await user.type(screen.getByLabelText('Título, lugar o persona'), 'dent');
    await user.press(await screen.findByRole('button', { name: 'Dentista, Mañana' }));

    expect(await screen.findByRole('button', { name: /^Dentista, 10:00/ })).toBeOnTheScreen();
  });

  it('points to the settings when the system no longer asks', async () => {
    const user = userEvent.setup();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    native.getCalendarPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Calendarios' }));
    await user.press(screen.getByRole('button', { name: 'Ver los calendarios del teléfono' }));

    expect(alert.mock.calls[0]?.[2]).toMatchObject([
      { text: 'Ahora no' },
      { text: 'Abrir ajustes' },
    ]);
  });
});
