import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import * as Calendar from 'expo-calendar';
import { Alert } from 'react-native';
import { Shell } from '../src/Shell';
import type { Recorder } from './native';
import { freshStore, renderWith } from './render';
import { now } from './samples';

const native = Calendar as unknown as Record<
  'getCalendarPermissions' | 'requestCalendarPermissions' | 'getCalendars' | 'listEvents',
  Recorder
>;
const getCalendar = Calendar.ExpoCalendar.get as unknown as Recorder;
const getEvent = Calendar.ExpoCalendarEvent.get as unknown as Recorder;

const dentist = {
  id: '7',
  calendarId: 'google',
  title: 'Dentista',
  startDate: new Date(2026, 7, 27, 10),
  endDate: new Date(2026, 7, 27, 11),
  allDay: false,
  timeZone: 'America/Lima',
  alarms: [{ relativeOffset: -45 }],
  status: 'confirmed',
  availability: 'busy',
};

type PhoneEvent = typeof dentist & { recurrenceRule?: object };

/** A phone with one calendar, which holds `event` and takes the changes to it. */
function phoneWith(event: PhoneEvent, attendees: { role: string; name?: string }[] = []) {
  const createEvent = jest.fn(async (details: Partial<PhoneEvent>) => ({
    ...dentist,
    id: 'new',
    ...details,
  }));
  const update = jest.fn(async (details: Partial<PhoneEvent>) => {
    Object.assign(kept, details);
  });
  const remove = jest.fn(async () => {});
  const openInCalendar = jest.fn(async () => {});

  const kept = {
    ...event,
    getAttendees: async () => attendees,
    update,
    delete: remove,
    openInCalendar,
  };

  native.getCalendars.mockResolvedValue([
    { id: 'google', title: 'Consultas', color: '#0B8043', allowsModifications: true },
    { id: 'holidays', title: 'Feriados', color: '#0B8043', allowsModifications: false },
  ]);
  native.listEvents.mockImplementation(async (_ids: string[], from: Date, to: Date) =>
    [event].filter(({ startDate, endDate }) => startDate < to && endDate > from)
  );
  getCalendar.mockResolvedValue({ createEvent });
  getEvent.mockResolvedValue(kept);

  return { createEvent, update, remove, openInCalendar };
}

/** Opens the app with the calendar already picked. */
async function openPicked() {
  const store = await freshStore(now);
  await store.updateSettings({ editablePhoneCalendars: ['phone:google'] });
  await renderWith(store, <Shell />);
  return userEvent.setup();
}

async function openDentist(user: ReturnType<typeof userEvent.setup>) {
  await user.press(await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' }));
  await user.press(screen.getByRole('button', { name: /^Dentista/ }));
}

describe("changing the phone's calendars", () => {
  beforeEach(() => {
    const granted = { granted: true, canAskAgain: true };
    native.getCalendarPermissions.mockResolvedValue(granted);
    native.requestCalendarPermissions.mockResolvedValue(granted);
  });

  it('changes no calendar until the person picks it', async () => {
    phoneWith(dentist);
    const store = await freshStore(now);
    const user = userEvent.setup();
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    expect(await screen.findByPlaceholderText('Título')).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Consultas' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Cerrar' }));

    await user.press(await screen.findByRole('button', { name: 'Calendarios' }));
    await user.press(await screen.findByRole('button', { name: 'Opciones de Feriados' }));
    expect(screen.getByRole('switch', { name: 'De consulta' })).toBeOnTheScreen();
    expect(screen.queryByRole('switch', { name: 'Crear y editar desde agenda' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Volver' }));
    await user.press(screen.getByRole('button', { name: 'Opciones de Consultas' }));
    await user.press(screen.getByRole('switch', { name: 'Crear y editar desde agenda' }));

    await waitFor(async () => {
      const { settings } = await store.load();
      expect(settings.editablePhoneCalendars).toEqual(['phone:google']);
    });
  });

  it('adds an event to a picked calendar', async () => {
    const { createEvent } = phoneWith(dentist);
    const user = await openPicked();

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(await screen.findByPlaceholderText('Título'), 'Control');
    await user.press(screen.getByRole('radio', { name: 'Consultas' }));
    await user.press(screen.getByRole('button', { name: 'Más opciones' }));
    expect(screen.queryByPlaceholderText(/^Nombre corto/)).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
    expect(getCalendar).toHaveBeenCalledWith('google');
    expect(createEvent.mock.calls[0]![0]).toMatchObject({
      title: 'Control',
      allDay: false,
      timeZone: 'America/Lima',
      alarms: [{ relativeOffset: -30 }],
    });
  });

  it("moves a new event to one of agenda's calendars once it repeats", async () => {
    phoneWith(dentist);
    const user = await openPicked();

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.press(await screen.findByRole('radio', { name: 'Consultas' }));
    await user.press(screen.getByRole('button', { name: 'No se repite' }));
    expect(screen.getByText(/^Si se repite, se guarda en/)).toBeOnTheScreen();

    await user.press(screen.getByRole('radio', { name: 'Por día' }));
    expect(screen.getByRole('button', { name: 'Cada día' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Consultas' })).not.toBeChecked();
  });

  it('writes only what the person changed', async () => {
    const { update } = phoneWith(dentist);
    const user = await openPicked();

    await openDentist(user);
    await user.press(await screen.findByRole('button', { name: 'Editar' }));
    await user.type(await screen.findByDisplayValue('Dentista'), ' nuevo');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('button', { name: /^Dentista nuevo/ })).toBeOnTheScreen();
    expect(update.mock.calls).toEqual([[{ title: 'Dentista nuevo' }]]);
  });

  it('deletes an event', async () => {
    const { remove } = phoneWith(dentist);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const user = await openPicked();

    await openDentist(user);
    await user.press(await screen.findByRole('button', { name: 'Editar' }));
    await user.press(await screen.findByRole('button', { name: 'Eliminar' }));
    const confirm = alert.mock.calls.at(-1)![2]!.find(({ text }) => text === 'Eliminar')!;
    await act(async () => confirm.onPress!());

    await waitFor(() => expect(screen.queryByRole('button', { name: /^Dentista/ })).toBeNull());
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['of a series', { ...dentist, recurrenceRule: { frequency: 'weekly' } }, []],
    ['with guests', dentist, [{ role: 'organizer' }, { role: 'attendee', name: 'Ana' }]],
  ])("leaves the changes to an event %s to the phone's app", async (_, event, attendees) => {
    const { openInCalendar } = phoneWith(event, attendees);
    const user = await openPicked();

    await openDentist(user);
    if (attendees.length > 0) expect(await screen.findByText('Ana')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Abrir en la app de calendario' }));

    await waitFor(() => expect(openInCalendar).toHaveBeenCalledTimes(1));
  });

  it('asks before it edits a calendar the person has not picked', async () => {
    phoneWith(dentist);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const store = await freshStore(now);
    const user = userEvent.setup();
    await renderWith(store, <Shell />);

    await openDentist(user);
    await user.press(await screen.findByRole('button', { name: 'Editar' }));
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();
    const allow = alert.mock.calls.at(-1)![2]!.find(({ text }) => text === 'Permitir')!;
    await act(async () => allow.onPress!());

    expect(await screen.findByRole('button', { name: 'Guardar' })).toBeOnTheScreen();
    expect((await store.load()).settings.editablePhoneCalendars).toEqual(['phone:google']);
  });
});
