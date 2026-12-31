import { expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import * as Calendar from 'expo-calendar';
import { Shell } from '../src/Shell';
import { appGoes, type Recorder } from './native';
import { freshStore, renderWith } from './render';
import { now } from './samples';

const mockListeners = new Set<() => void>();

// Jest runs as iOS, which has no such module.
jest.mock('expo', () => {
  const expo = jest.requireActual<typeof import('expo')>('expo');
  const calendarChanges = {
    watch: async () => {},
    addListener: (_event: string, listener: () => void) => {
      mockListeners.add(listener);
      return { remove: () => mockListeners.delete(listener) };
    },
  };

  // The rest stays unread, since some of it warns once it is.
  return Object.create(expo, {
    requireOptionalNativeModule: {
      value: (name: string) =>
        name === 'CalendarChanges' ? calendarChanges : expo.requireOptionalNativeModule(name),
    },
  });
});

const native = Calendar as unknown as Record<
  'getCalendarPermissions' | 'getCalendars' | 'listEvents',
  Recorder
>;

const dentist = {
  id: '7',
  calendarId: 'google',
  title: 'Dentista',
  startDate: new Date(2026, 7, 27, 10),
  endDate: new Date(2026, 7, 27, 11),
  allDay: false,
  status: 'confirmed',
};

it('reads the calendars again when the system tells of a change, and not on a return', async () => {
  native.getCalendarPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
  native.getCalendars.mockResolvedValue([{ id: 'google', title: 'Consultas', color: '#0B8043' }]);
  native.listEvents.mockResolvedValue([]);
  await renderWith(await freshStore(now), <Shell />);
  await screen.findByRole('button', { name: 'jue, 27 de agosto, sin eventos' });
  const readAtStart = native.listEvents.mock.calls.length;

  await appGoes('active');
  expect(native.listEvents).toHaveBeenCalledTimes(readAtStart);

  native.listEvents.mockResolvedValue([dentist]);
  await act(async () => {
    for (const listener of mockListeners) listener();
  });
  expect(
    await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' })
  ).toBeOnTheScreen();
});
