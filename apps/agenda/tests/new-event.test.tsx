import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { Shell } from '../src/Shell';
import { appGoes, recorderOf } from './native';
import { allowed, freshStore, permissions, renderWith } from './render';
import { at, now } from './samples';

// The native scheduler behind expo-notifications. jest-expo stands it in with
// a recorder, so these are the calls the OS alarm queue would receive.
const scheduler = recorderOf<'scheduleNotificationAsync' | 'cancelAllScheduledNotificationsAsync'>(
  'expo-notifications',
  'NotificationScheduler'
);

beforeEach(() => {
  permissions.getPermissionsAsync.mockResolvedValue(allowed);
  permissions.requestPermissionsAsync.mockResolvedValue(allowed);
  scheduler.scheduleNotificationAsync.mockClear();
  scheduler.scheduleNotificationAsync.mockImplementation(async (id: string) => id);
  jest
    .spyOn(Alert, 'alert')
    .mockClear()
    .mockImplementation(() => {});
});

describe('a new event', () => {
  it('starts at the next full hour, is saved, and shows in the month and among the next ones', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();

    await user.type(screen.getByLabelText('Título'), 'Almuerzo');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByRole('button', { name: 'Almuerzo, Hoy, 10:00 – 11:00 a. m.' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'mié, 26 de agosto, 1 evento' })).toBeOnTheScreen();

    await waitFor(() => expect(scheduler.scheduleNotificationAsync).toHaveBeenCalledTimes(1));
    const [, content] = scheduler.scheduleNotificationAsync.mock.lastCall ?? [];
    expect(content).toMatchObject({ title: 'Almuerzo' });
  });

  it('keeps its reminder through a return to the app and the next new event', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);

    async function add(title: string) {
      await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
      await user.type(screen.getByLabelText('Título'), title);
      await user.press(screen.getByRole('button', { name: 'Guardar' }));
    }

    await add('Almuerzo');
    await waitFor(() => expect(scheduler.scheduleNotificationAsync).toHaveBeenCalledTimes(1));
    scheduler.cancelAllScheduledNotificationsAsync.mockClear();

    await appGoes('active');
    await add('Cena');

    await waitFor(() => expect(scheduler.scheduleNotificationAsync).toHaveBeenCalledTimes(2));
    expect(scheduler.scheduleNotificationAsync.mock.lastCall?.[1]).toMatchObject({ title: 'Cena' });
    expect(scheduler.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });

  it('reminds as many times as the person marks', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Vuelo');
    await user.press(screen.getByRole('button', { name: '30 minutos antes' }));
    await user.press(screen.getByRole('checkbox', { name: '10 minutos antes' }));
    expect(
      screen.getByRole('button', { name: '10 minutos antes y 30 minutos antes' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(scheduler.scheduleNotificationAsync).toHaveBeenCalledTimes(2));
  });

  it('says that its reminder will not sound once the person refused notifications', async () => {
    const refused = { status: 'denied', granted: false, canAskAgain: false, expires: 'never' };
    permissions.getPermissionsAsync.mockResolvedValue(refused);
    permissions.requestPermissionsAsync.mockResolvedValue(refused);

    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    expect(screen.queryByText('Avisos apagados')).toBeNull();
    await user.type(screen.getByLabelText('Título'), 'Almuerzo');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('button', { name: /^Almuerzo/ });

    await user.press(screen.getByRole('button', { name: 'Nuevo evento' }));
    expect(await screen.findByText('Avisos apagados')).toBeOnTheScreen();

    permissions.getPermissionsAsync.mockResolvedValue(allowed);
    await appGoes('active');
    await waitFor(() => expect(screen.queryByText('Avisos apagados')).toBeNull());
  });

  it('can be written in the time of another city', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Llamada');
    await user.press(screen.getByRole('button', { name: 'Más opciones' }));
    await user.press(screen.getByRole('button', { name: 'Hora de Lima' }));
    await user.type(screen.getByLabelText('Ciudad o país'), 'madrid');
    await user.press(screen.getByRole('button', { name: 'Madrid, España' }));

    expect(screen.getByText('En tu hora: Mié, 26 de ago, 3:00 – 4:00 a. m.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events).toMatchObject([{ start: at(26, 3), end: at(26, 4), zone: 'Europe/Madrid' }]);
    });
  });

  it('keeps its length when the start moves, and repeats a number of times', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Curso');

    await user.press(screen.getByRole('button', { name: /^Empieza/ }));
    await user.press(screen.getByText('p. m.'));
    await user.press(screen.getAllByRole('button', { name: 'vie, 28 de agosto' }).at(-1)!);

    await user.press(screen.getByRole('button', { name: 'No se repite' }));
    await user.press(screen.getByRole('radio', { name: 'Por semana' }));
    await user.press(screen.getByRole('button', { name: 'Cada cuánto: más' }));
    await user.press(screen.getByRole('checkbox', { name: 'lunes' }));
    await user.press(screen.getByRole('radio', { name: 'Varias veces' }));
    await user.press(screen.getByRole('button', { name: 'Cuántas veces: menos' }));
    expect(
      screen.getByRole('button', { name: 'Cada 2 semanas: lun y vie, 9 veces' })
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events).toMatchObject([
        {
          start: at(28, 22),
          end: at(28, 23),
          repeat: { every: 'week', interval: 2, weekdays: [1, 5], count: 9, until: null },
        },
      ]);
    });
  });

  it('becomes a birthday: a whole day, every year', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.press(screen.getByRole('radio', { name: 'Cumpleaños' }));
    await user.type(screen.getByLabelText('Título'), 'Ana');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events).toMatchObject([
        {
          kind: 'birthday',
          allDay: true,
          start: at(26, 0),
          end: at(27, 0),
          repeat: { every: 'year', interval: 1, count: null },
        },
      ]);
    });
  });

  it('goes to a calendar that is shown, once however often it is saved', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.showCalendars({ personal: 'never' });
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Almuerzo');

    const save = screen.getByRole('button', { name: 'Guardar' });
    await act(async () => {
      void fireEvent.press(save);
      void fireEvent.press(save);
    });

    expect(await screen.findByRole('button', { name: /^Almuerzo/ })).toBeOnTheScreen();
    expect((await store.load()).events).toMatchObject([{ calendarId: 'work' }]);
  });

  it('starts today when the app comes back on another day', async () => {
    const user = userEvent.setup();
    let clock = at(26, 22);
    const store = { ...(await freshStore(now)), now: () => clock };
    await renderWith(store, <Shell />);
    await screen.findByRole('button', { name: 'Nuevo evento' });

    await appGoes('background');
    clock = at(27, 8, 10);
    await appGoes('active');
    await user.press(screen.getByRole('button', { name: 'Nuevo evento' }));

    expect(
      screen.getByRole('button', { name: 'Empieza, 9:00 a. m., Jue, 27 de ago' })
    ).toBeOnTheScreen();
  });

  it('asks before it throws a draft away', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Almuerzo');
    await user.press(screen.getByRole('button', { name: 'Cerrar' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      '¿Descartar los cambios?',
      undefined,
      expect.anything()
    );
    expect(screen.getByLabelText('Título')).toHaveDisplayValue('Almuerzo');
  });
});
