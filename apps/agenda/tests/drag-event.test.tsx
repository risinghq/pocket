import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { EventDraft } from '../src/calendar/model';
import { repeating } from '../src/calendar/repeat';
import { Shell } from '../src/Shell';
import { freshStore, renderWith } from './render';
import { at, meeting, now } from './samples';

type Finger = { x: number; y: number };

let clock = 0;

/** The event React Native sends for one finger on the screen. */
function touch({ x, y }: Finger, from: Finger = { x, y }) {
  clock += 16;
  const finger = {
    touchActive: true,
    startPageX: from.x,
    startPageY: from.y,
    startTimeStamp: 0,
    currentPageX: x,
    currentPageY: y,
    currentTimeStamp: clock,
    previousPageX: from.x,
    previousPageY: from.y,
    previousTimeStamp: clock - 16,
  };

  return {
    nativeEvent: { touches: [{ pageX: x, pageY: y }], pageX: x, pageY: y, timestamp: clock },
    touchHistory: {
      touchBank: [finger],
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: clock,
    },
  };
}

/** Holds the meeting on its day to lift it, then drags it down by `points` with a second touch. */
async function dragMeeting(event: EventDraft, points: number) {
  const user = userEvent.setup();
  const store = await freshStore(now);
  await store.addEvent(event);
  await renderWith(store, <Shell />);

  await user.press(await screen.findByRole('button', { name: /^jue, 27 de agosto/ }));
  await liftAndDrag(user, { x: 0, y: points });

  return { user, store };
}

/** Lifts the meeting of the grid on screen and drags it `by` that far. */
async function liftAndDrag(user: ReturnType<typeof userEvent.setup>, by: Finger) {
  await user.longPress(
    screen.getByRole('button', { name: /^Revisión de diseño, 3:00 – 4:00 p\. m\./ })
  );

  // Jest lays nothing out.
  const layout = { nativeEvent: { layout: { width: 300, height: 800 } } };
  await fireEvent(screen.getByTestId('hours'), 'layout', layout);
  await fireEvent(screen.getByTestId('day-columns'), 'layout', layout);

  const from = { x: 200, y: 400 };
  const to = { x: from.x + by.x, y: from.y + by.y };
  const grid = screen.getByTestId('time-grid');
  await fireEvent(screen.getByTestId('lifted-event'), 'startShouldSetResponder');
  await fireEvent(grid, 'responderGrant', touch(from));
  await fireEvent(grid, 'responderMove', touch(to, from));
  await fireEvent(grid, 'responderRelease', touch(to, from));
}

describe('dragging an event', () => {
  it('saves it at the time it is let go', async () => {
    // 60 points an hour.
    const { store } = await dragMeeting(meeting, 90);

    expect(
      await screen.findByRole('button', { name: 'Revisión de diseño, 4:30 – 5:30 p. m.' })
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('lifted-event')).toBeNull();

    const { events } = await store.load();
    expect(events).toMatchObject([{ start: at(27, 16, 30), end: at(27, 17, 30) }]);
  });

  it('lands on the day of the next column when the week leaves one out', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent({ ...meeting, start: at(28, 15), end: at(28, 16) });
    await store.addEvent({ ...meeting, title: 'Almuerzo', start: at(30, 12), end: at(30, 13) });
    await renderWith(store, <Shell />);
    await user.press(await screen.findByRole('tab', { name: 'Semana' }));
    expect(screen.queryByRole('button', { name: /^sáb, 29 de agosto/ })).toBeNull();

    // Six columns of 50 points: Monday to Friday, and Sunday.
    await liftAndDrag(user, { x: 50, y: 0 });

    await waitFor(async () => {
      const { events } = await store.load();
      expect(events.map(({ start }) => start)).toContain(at(30, 15));
    });
  });

  it('asks how much of a series moves', async () => {
    const { user, store } = await dragMeeting({ ...meeting, repeat: repeating('week') }, 60);

    expect(await screen.findByRole('button', { name: 'Solo este día' })).toBeOnTheScreen();
    expect(screen.getByTestId('lifted-event')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Solo este día' }));
    expect(
      await screen.findByRole('button', { name: /^Revisión de diseño, 4:00 – 5:00 p\. m\./ })
    ).toBeOnTheScreen();

    const { events } = await store.load();
    expect(events).toHaveLength(2);
  });
});
