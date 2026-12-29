import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { repeating } from '../src/calendar/repeat';
import { Shell } from '../src/Shell';
import { freshStore, renderWith } from './render';
import { at, meeting, now } from './samples';

const weekly = repeating('week');

/** Presses the button of the open system dialog that has this label. */
async function answerDialog(label: string) {
  const [, , buttons] = jest.mocked(Alert.alert).mock.lastCall ?? [];

  await act(async () => buttons?.find(({ text }) => text === label)?.onPress?.());
}

beforeEach(() => {
  jest
    .spyOn(Alert, 'alert')
    .mockClear()
    .mockImplementation(() => {});
});

describe('an existing event', () => {
  it('moves the whole series when one of its days is moved', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(13, 15), end: at(13, 16), repeat: weekly });
    await renderWith(store, <Shell />);

    const [next] = await screen.findAllByRole('button', { name: /^Revisión de diseño, Jue 27/ });
    await user.press(next!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.press(screen.getByRole('button', { name: /^Empieza/ }));
    await user.press(screen.getAllByRole('button', { name: 'vie, 28 de agosto' }).at(-1)!);
    await user.press(screen.getByRole('button', { name: 'Guardar' }));
    await user.press(screen.getByRole('button', { name: 'Toda la serie' }));

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events).toMatchObject([{ start: at(14, 15), end: at(14, 16) }]);
    });
  });

  it('changes only the day it was opened on when asked to', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    const id = await store.addEvent({
      ...meeting,
      start: at(20, 15),
      end: at(20, 16),
      repeat: weekly,
    });
    await renderWith(store, <Shell />);

    const [next] = await screen.findAllByRole('button', { name: /^Revisión de diseño, Jue 27/ });
    await user.press(next!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    const title = screen.getByDisplayValue('Revisión de diseño');
    await user.clear(title);
    await user.type(title, 'Comité');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));
    await user.press(screen.getByRole('button', { name: 'Solo este día' }));

    await waitFor(async () => {
      const { events, marks } = await store.load();
      expect(events).toHaveLength(2);
      expect(events).toContainEqual(
        expect.objectContaining({ title: 'Comité', start: at(27, 15), repeat: null })
      );
      expect(marks).toEqual([{ eventId: id, index: 1, mark: 'skipped' }]);
    });
  });

  it('ends its series when the following days are deleted', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(13, 15), end: at(13, 16), repeat: weekly });
    await renderWith(store, <Shell />);

    const [next] = await screen.findAllByRole('button', { name: /^Revisión de diseño, Jue 27/ });
    await user.press(next!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.press(screen.getByRole('button', { name: 'Eliminar' }));
    await user.press(screen.getByRole('button', { name: 'Este y los siguientes' }));

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events).toMatchObject([{ start: at(13, 15), repeat: { ...weekly, count: 2 } }]);
    });
  });

  it('stays on the day it was opened when it stops repeating', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    const id = await store.addEvent({
      ...meeting,
      start: at(20, 15),
      end: at(20, 16),
      repeat: weekly,
    });
    await store.markOccurrence(id, 0, 'skipped');
    await renderWith(store, <Shell />);

    const [next] = await screen.findAllByRole('button', { name: /^Revisión de diseño/ });
    await user.press(next!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.press(screen.getByRole('button', { name: 'Cada semana' }));
    await user.press(screen.getByRole('radio', { name: 'No' }));
    await user.press(screen.getByRole('button', { name: 'Guardar' }));
    await user.press(screen.getByRole('button', { name: 'Toda la serie' }));

    await waitFor(async () => {
      const { events, marks } = await store.load();
      expect(events).toMatchObject([{ start: at(27, 15), repeat: null }]);
      expect(marks).toEqual([]);
    });
  });

  it('is deleted after a confirmation', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: /^Revisión de diseño/ }));
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.press(screen.getByRole('button', { name: 'Eliminar' }));
    await answerDialog('Eliminar');

    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
    expect((await store.load()).events).toEqual([]);
  });
});
