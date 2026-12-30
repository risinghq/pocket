import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { Database } from '@rising/store';
import { memoryDatabase } from '@rising/store/testing';
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { openDatabaseAsync } from 'expo-sqlite';
import { Alert, type AlertButton } from 'react-native';
import { repeating } from '../src/calendar/repeat';
import { migrations, type Store } from '../src/data/store';
import { Shell } from '../src/Shell';
import { recorderOf, type Recorder } from './native';
import { freshStore, renderWith } from './render';
import { meeting, now } from './samples';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

const picker = getDocumentAsync as unknown as Recorder;
const opener = openDatabaseAsync as unknown as Recorder;
const sharing = recorderOf<'shareAsync'>('expo-sharing', 'SharingNativeModule');

const report = { id: 'a', name: 'Informe.pdf', type: 'application/pdf' };
const reportFile = () => new File(Paths.document, 'attachments', report.id, report.name);

/** Every database file the app opens is `db`, so what is saved to it can be restored. */
function databaseFileIs(db: Database) {
  opener.mockResolvedValue({ ...db, closeAsync: async () => {} });
}

function picksFile() {
  const file = new File(Paths.cache, 'copia.db');
  file.create({ overwrite: true });
  picker.mockResolvedValueOnce({ canceled: false, assets: [{ uri: file.uri, name: file.name }] });
}

async function pressInSettings(label: string) {
  const user = userEvent.setup();
  await user.press(await screen.findByRole('button', { name: 'Calendarios' }));
  await user.press(await screen.findByRole('button', { name: 'Ajustes' }));
  await user.press(await screen.findByRole('button', { name: label }));
}

async function answerAlert(text: string) {
  await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
  const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2] as AlertButton[];

  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

/** A store with a changed calendar, a marked series and an event with a file. */
async function fullStore(): Promise<Store> {
  const store = await freshStore(now);
  const calendarId = await store.addCalendar({ name: 'Estudio', tone: 'orange' });
  const seriesId = await store.addEvent({
    ...meeting,
    calendarId,
    repeat: repeating('week', { weekdays: [1, 4] }),
  });

  await store.markOccurrence(seriesId, 2, 'skipped');
  await store.addEvent({ ...meeting, title: 'Entrega', attachments: [report] });
  await store.updateSettings({ weekStart: 0 });

  reportFile().create({ intermediates: true, overwrite: true });
  reportFile().writeSync('the report');

  return store;
}

beforeEach(() => {
  jest
    .spyOn(Alert, 'alert')
    .mockClear()
    .mockImplementation(() => {});
});

describe('a backup', () => {
  it('brings everything back on another phone', async () => {
    const db = memoryDatabase();
    databaseFileIs(db);
    const original = await fullStore();
    const { unmount } = await renderWith(original, <Shell />);
    await pressInSettings('Guardar una copia');
    await waitFor(() => expect(sharing.shareAsync).toHaveBeenCalled());
    await unmount();

    reportFile().delete();
    const other = await freshStore(now);
    await other.addEvent({ ...meeting, title: 'Sobra' });
    await other.showCalendars({ 'phone:7': 'never' });
    await renderWith(other, <Shell />);
    picksFile();
    await pressInSettings('Restaurar una copia');
    await answerAlert('Restaurar');

    const saved = await original.load();
    await waitFor(async () => {
      expect(await other.load()).toEqual({
        ...saved,
        settings: {
          ...saved.settings,
          phoneCalendarShow: { 'phone:7': 'never' },
          exactAlarmsAsked: expect.any(Boolean),
          notificationsAsked: true,
        },
      });
    });
    expect(reportFile().textSync()).toBe('the report');
  });

  it.each([
    ['is not one', 'PRAGMA user_version = 1', /no es una copia/],
    [
      'comes from a later agenda',
      `PRAGMA application_id = ${0x61676e64}; PRAGMA user_version = ${migrations.length + 1}`,
      /versión más nueva/,
    ],
  ])('changes nothing when the file %s', async (_, setUp, reason) => {
    const db = memoryDatabase();
    await db.execAsync(setUp);
    databaseFileIs(db);
    const store = await fullStore();
    const before = await store.load();
    await renderWith(store, <Shell />);

    picksFile();
    await pressInSettings('Restaurar una copia');

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'No se pudo leer la copia',
        expect.stringMatching(reason)
      )
    );
    expect(await store.load()).toEqual(before);
  });
});
