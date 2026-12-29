import { haptic } from '@rising/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder } from 'react-native';
import { dayOf, daysBetween, minuteOfDay, type Day } from '../calendar/dates';
import { dragged, type Grip, type Span } from '../calendar/drag';
import type { Occurrence } from '../calendar/occurrences';
import { minutesIn, type HourScale } from './hourScale';
import type { EdgeScroll } from './useEdgeScroll';

/** An event off the grid, at the time it would have if it were let go. */
export type Lifted = { occurrence: Occurrence; span: Span };

export type EventDragOptions = {
  days: readonly Day[];
  scale: HourScale;
  edge: EdgeScroll;
  /** Saves the new time. The event goes back to the grid when it resolves. */
  onMove: (occurrence: Occurrence, span: Span) => Promise<unknown>;
};

/** How far a finger shakes while it only holds an event, which must not scroll the grid. */
const slack = 10;

function clamp(value: number, least: number, most: number): number {
  return Math.min(Math.max(value, least), most);
}

/**
 * The days an event goes when it crosses `columns`, so that it starts on one of
 * those shown. The columns of a week that leaves out days are not a day apart.
 */
function daysAcross(days: readonly Day[], start: number, columns: number): number {
  const from = dayOf(start);
  const column = days.indexOf(from);

  // It began before the first column, and only moves forward.
  if (column < 0) return clamp(columns, 0, daysBetween(from, days.at(-1)!));

  return daysBetween(from, days[clamp(column + columns, 0, days.length - 1)]!);
}

/** The minutes the held part of an event goes when the finger is `down` points from where it began. */
function minutesDown(scale: HourScale, span: Span, grip: Grip, down: number): number {
  const lastDay = dayOf(Math.max(span.start, span.end - 1));
  const from = grip === 'end' ? minutesIn(lastDay, span).to : minuteOfDay(span.start);

  return scale.minuteAt(scale.yAt(from) + down) - from;
}

/**
 * Moves and resizes events of the grid. Holding an event lifts it, and the same
 * touch can drag it on. Once lifted, it can also be dragged by its ends, until
 * it is let go at a new time or put down.
 */
export function useEventDrag({ days, scale, edge, onMove }: EventDragOptions) {
  const [lifted, setLifted] = useState<(Lifted & { days: readonly Day[] }) | null>(null);
  const [held, setHeld] = useState(false);
  const grip = useRef<Grip | null>(null);
  /** Whether the touch on the screen is the one that lifted the event. */
  const lifting = useRef(false);
  const columnsWidth = useRef(0);

  // Another week or day leaves the event where it was.
  const shown = lifted?.days === days ? lifted : null;

  function lift(occurrence: Occurrence) {
    const { start, end } = occurrence;

    haptic('lift');
    grip.current = 'whole';
    lifting.current = true;
    setLifted({ occurrence, span: { start, end }, days });
    setHeld(true);
  }

  function putDown() {
    setLifted(null);
  }

  function place(span: Span) {
    setLifted((current) => {
      if (!current) return null;
      const same = current.span.start === span.start && current.span.end === span.end;
      return same ? current : { ...current, span };
    });
  }

  function drop({ occurrence, span }: Lifted, by: Grip) {
    const unmoved = span.start === occurrence.start && span.end === occurrence.end;

    if (!unmoved) void onMove(occurrence, span).then(putDown);
    // A finger that holds an event shakes a little. Only a later tap puts it down.
    else if (by === 'whole' && !lifting.current) putDown();
  }

  const latest = useRef({ shown, days, scale, edge, place, drop });
  useEffect(() => {
    latest.current = { shown, days, scale, edge, place, drop };
  });

  const { handlers, letGo } = useMemo(() => {
    let drag: { from: Span; offset: number; grip: Grip; dx: number; dy: number } | null = null;

    function begin() {
      const { shown: event, edge: scroll } = latest.current;
      if (!event || !grip.current) return;

      scroll.start();
      drag = { from: event.span, offset: scroll.offset(), grip: grip.current, dx: 0, dy: 0 };
      setHeld(true);
    }

    function follow() {
      if (!drag) return;

      const { days: columns, scale: hours, edge: scroll, place: put } = latest.current;
      const across = Math.round(drag.dx / (columnsWidth.current / columns.length));
      const down = drag.dy + scroll.offset() - drag.offset;

      put(
        dragged(drag.from, drag.grip, {
          days: daysAcross(columns, drag.from.start, across),
          minutes: minutesDown(hours, drag.from, drag.grip, down),
        })
      );
    }

    function end() {
      const by = drag?.grip ?? null;

      latest.current.edge.stop();
      drag = null;
      grip.current = null;
      setHeld(false);
      return by;
    }

    const responder = PanResponder.create({
      // A new touch holds nothing until the part under it says so with `grab`.
      onStartShouldSetPanResponderCapture: () => {
        grip.current = null;
        lifting.current = false;
        return false;
      },
      onStartShouldSetPanResponder: () => grip.current !== null,
      // The touch that lifted the event began on it, and goes on as a drag.
      onMoveShouldSetPanResponderCapture: () => grip.current !== null,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: begin,
      onPanResponderMove: (_, { dx, dy, moveY }) => {
        if (!drag) return;

        drag.dx = dx;
        drag.dy = dy;
        follow();
        if (Math.hypot(dx, dy) > slack) latest.current.edge.follow(moveY, follow);
      },
      onPanResponderRelease: () => {
        const by = end();
        const { shown: event, drop: release } = latest.current;
        if (event && by) release(event, by);
      },
      onPanResponderTerminate: end,
    });

    return {
      handlers: responder.panHandlers,
      /** The touch that lifted the event ended without dragging it. */
      letGo() {
        if (!drag) end();
      },
    };
  }, [latest, grip, lifting, columnsWidth]);

  return {
    lifted: shown,
    /** Whether a finger is on the event, when the grid must not scroll under it. */
    held,
    handlers,
    lift,
    letGo,
    grab: (part: Grip) => {
      grip.current = part;
    },
    putDown,
    onColumnsLayout: (width: number) => {
      columnsWidth.current = width;
    },
  };
}
