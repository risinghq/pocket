import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen, userEvent, within } from '@testing-library/react-native';
import { Shell } from '../src/Shell';
import { freshStore, renderWith } from './render';
import { meeting, now } from './samples';

describe('the views', () => {
  it('opens a day from the month and adds an event at the half hour tapped', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'jue, 27 de agosto, 1 evento' }));
    expect(
      screen.getByRole('button', { name: 'Revisión de diseño, 3:00 – 4:00 p. m.' })
    ).toBeOnTheScreen();

    // 60 points an hour: just past 8:30.
    await fireEvent.press(
      screen.getByRole('button', { name: 'Agregar evento el jue, 27 de agosto' }),
      { nativeEvent: { locationY: 8.6 * 60 } }
    );
    expect(
      screen.getByRole('button', { name: 'Empieza, 8:30 a. m., Jue, 27 de ago' })
    ).toBeOnTheScreen();
  });

  it('shows another month from its chip, and comes back with today', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);

    await user.press(await screen.findByRole('radio', { name: 'octubre 2026' }));
    expect(
      screen.getByRole('button', { name: 'sáb, 31 de octubre, sin eventos' })
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('radio', { name: 'enero 2027' }));
    expect(screen.getByRole('button', { name: 'Año 2027, cambiar' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Ir a hoy' }));
    expect(screen.getByRole('radio', { name: 'agosto 2026' })).toBeChecked();
  });

  it('leaves out the events of a hidden calendar', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Calendarios' }));
    await user.press(screen.getByRole('switch', { name: 'Mostrar Trabajo' }));

    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
  });

  it('finds an event by a guest and opens its day', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Buscar' }));
    await user.type(screen.getByLabelText('Título, lugar o persona'), 'sam');
    await user.press(screen.getByRole('button', { name: 'Revisión de diseño, Mañana' }));

    const day = await screen.findByRole('button', { name: 'jue, 27 de agosto' });
    expect(within(day).getByText('27')).toBeOnTheScreen();
    expect(day).toBeSelected();
  });
});
