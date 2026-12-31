import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen, userEvent, within } from '@testing-library/react-native';
import { quietHourHeight } from '../src/components/hourScale';
import { Shell } from '../src/Shell';
import { freshStore, renderWith } from './render';
import { at, meeting, now } from './samples';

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

    // Just past 8:30, in the empty stretch before the event.
    await fireEvent.press(
      screen.getByRole('button', { name: 'Agregar evento el jue, 27 de agosto' }),
      { nativeEvent: { locationY: 8.6 * quietHourHeight } }
    );
    expect(
      screen.getByRole('button', { name: 'Empieza, 8:30 a. m., Jue, 27 de ago' })
    ).toBeOnTheScreen();
  });

  it('shows the names of a past week before it opens one of its days', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(11, 15), end: at(11, 16) });
    await renderWith(store, <Shell />);

    const day = await screen.findByRole('button', { name: 'mar, 11 de agosto, 1 evento' });
    expect(screen.queryByText('Revisión')).toBeNull();

    await user.press(day);
    expect(screen.getByText('Revisión')).toBeOnTheScreen();

    await user.press(day);
    expect(screen.getByRole('button', { name: /^Revisión de diseño/ })).toBeOnTheScreen();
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
    await user.press(screen.getByRole('switch', { name: 'Trabajo' }));

    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();
  });

  it('shows a calendar for reference over the hours only when asked', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await store.showCalendars({ work: 'asked' });
    await renderWith(store, <Shell />);
    expect(await screen.findByText('Tu agenda está libre')).toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Semana' }));
    expect(screen.queryByRole('button', { name: /^Revisión de diseño/ })).toBeNull();

    await user.press(screen.getByRole('checkbox', { name: 'Trabajo' }));
    expect(screen.getByRole('button', { name: /^Revisión de diseño/ })).toBeOnTheScreen();
  });

  it('keeps the weekend on a page of its own, unless the seven days are wanted', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(29, 10), end: at(29, 11) });
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('tab', { name: 'Semana' }));

    expect(screen.getByRole('button', { name: 'vie, 28 de agosto' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'sáb, 29 de agosto' })).toBeNull();

    const weekend = { name: 'Fin de semana, 1 evento' };
    await user.press(screen.getByRole('checkbox', weekend));
    expect(screen.getByRole('button', { name: 'dom, 30 de agosto' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Revisión de diseño/ })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'vie, 28 de agosto' })).toBeNull();

    await user.press(screen.getByRole('checkbox', weekend));
    expect(screen.getByRole('button', { name: 'vie, 28 de agosto' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Calendarios' }));
    await user.press(screen.getByRole('button', { name: 'Ajustes' }));
    await user.press(screen.getByRole('tab', { name: 'Los siete' }));
    expect(
      await screen.findByRole('button', { name: 'dom, 30 de agosto', includeHiddenElements: true })
    ).toBeOnTheScreen();
  });

  it('names every event that shares an hour of the weekend with a short word', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    const together = { ...meeting, start: at(29, 10), end: at(29, 11) };
    await store.addEvent({ ...together, title: 'Taller' });
    await store.addEvent({ ...together, title: 'Dentista' });
    await store.addEvent(together);
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('tab', { name: 'Semana' }));
    await user.press(screen.getByRole('checkbox', { name: 'Fin de semana, 3 eventos' }));

    const workshop = screen.getByRole('button', { name: /^Taller/ });
    expect(within(workshop).getByText(/^Tall\./)).toBeOnTheScreen();
    const dentist = screen.getByRole('button', { name: /^Dentista/ });
    expect(within(dentist).getByText(/^Dent\./)).toBeOnTheScreen();
  });

  it('names one of two overlapping events in the week and still opens the other', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, title: 'Taller', start: at(27, 15), end: at(27, 17) });
    await store.addEvent({ ...meeting, title: 'Dentista', start: at(27, 15), end: at(27, 16) });
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('tab', { name: 'Semana' }));
    expect(
      within(screen.getByRole('button', { name: /^Taller/ })).getByText('Tall.')
    ).toBeOnTheScreen();

    const strip = screen.getByRole('button', { name: /^Dentista/ });
    expect(within(strip).queryByText(/./)).toBeNull();

    await user.press(strip);
    expect(await screen.findByText('Dentista')).toBeOnTheScreen();
  });

  it('finds an event by a guest and opens its day at its hour', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(27, 20), end: at(27, 21) });
    await renderWith(store, <Shell />);

    await user.press(await screen.findByRole('button', { name: 'Buscar' }));
    await user.type(screen.getByLabelText('Título, lugar o persona'), 'sam');
    await user.press(screen.getByRole('button', { name: 'Revisión de diseño, Mañana' }));

    const day = await screen.findByRole('button', { name: 'jue, 27 de agosto' });
    expect(within(day).getByText('27')).toBeOnTheScreen();
    expect(day).toBeSelected();
    expect(screen.getByTestId('hours')).toHaveProp('contentOffset', {
      x: 0,
      y: 19 * quietHourHeight,
    });
  });
});
