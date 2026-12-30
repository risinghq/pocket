import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import * as Calendar from 'expo-calendar';
import { Root } from '../src/Root';
import type { Recorder } from './native';
import { freshStore, renderWith } from './render';
import { at, now } from './samples';

const native = Calendar as unknown as Record<
  'getCalendarPermissions' | 'requestCalendarPermissions' | 'getCalendars' | 'listEvents',
  Recorder
>;

const calendars = [
  { id: 'mine', title: 'Principal', color: '#0B8043', isPrimary: true, allowsModifications: true },
  { id: 'room', title: 'Sala 2', color: '#0B8043', isPrimary: true, allowsModifications: false },
];

/** Four classes in the room every weekday of the coming month. */
const classes = Array.from({ length: 31 }, (_, day) =>
  [8, 10, 12, 14].map((hour) => ({
    id: `${day} ${hour}`,
    calendarId: 'room',
    title: 'Clase',
    startDate: new Date(at(24 + day, hour)),
    endDate: new Date(at(24 + day, hour + 1)),
    allDay: false,
    status: 'confirmed',
  }))
).flat();

function allow() {
  const granted = { granted: true, canAskAgain: true };
  native.getCalendarPermissions.mockResolvedValue(granted);
  native.requestCalendarPermissions.mockResolvedValue(granted);
}

describe('the welcome', () => {
  beforeEach(() => {
    native.getCalendarPermissions.mockResolvedValue({ granted: false, canAskAgain: true });
    native.getCalendars.mockResolvedValue(calendars);
    native.listEvents.mockImplementation(async (ids: string[], from: Date, to: Date) =>
      classes.filter(
        ({ calendarId, startDate, endDate }) =>
          ids.includes(calendarId) && startDate < to && endDate > from
      )
    );
  });

  it('turns off the calendar that fills the month, and asks where new events go', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Root />);

    await user.press(await screen.findByRole('button', { name: 'Empezar' }));
    allow();
    await user.press(screen.getByRole('button', { name: 'Conectar mis calendarios' }));

    const room = await screen.findByRole('switch', { name: 'Sala 2' });
    expect(room).not.toBeChecked();
    expect(screen.getAllByText(/^De consulta/)).toHaveLength(1);

    await user.press(room);
    expect(room).toBeChecked();
    await user.press(room);
    expect(screen.getAllByText(/^De consulta/)).toHaveLength(1);
    await user.press(screen.getByRole('button', { name: 'Listo' }));

    expect(await screen.findByRole('radio', { name: 'Principal' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Sala 2' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Listo' }));
    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();

    const { settings } = await store.load();
    expect(settings).toMatchObject({
      onboarded: true,
      phoneCalendarShow: { 'phone:room': 'asked' },
    });

    await user.press(screen.getByRole('button', { name: 'Nuevo evento' }));
    expect(screen.getByRole('radio', { name: 'Principal' })).toBeChecked();
  });

  it('can be passed without the calendars of the phone, once', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    const { unmount } = await renderWith(store, <Root />);

    await user.press(await screen.findByRole('button', { name: 'Empezar' }));
    await user.press(screen.getByRole('button', { name: 'Ahora no' }));
    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
    await unmount();

    await renderWith(store, <Root />);
    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
  });

  it('is followed by a proposal when a calendar fills the month later', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.updateSettings({ onboarded: true });
    allow();
    await renderWith(store, <Root />);

    await user.press(await screen.findByRole('button', { name: 'Dejar de consulta' }));

    await waitFor(() => expect(screen.queryByText('Tu mes está muy lleno')).toBeNull());
    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
  });
});
