import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { addMonths, monthOf, type Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { hearsChanges, onCalendarsChange, watchCalendars } from './calendarChanges';
import { askForCalendars, calendarsAllowed, readPhone } from './phoneCalendars';
import type { Reading } from './phoneCalendars';
import { nothing, phoneReader, type PhoneReader } from './phoneReader';
import { askToChangeCalendars } from './writePhone';

/** The month of `day` with `before` months ahead of it and `after` past it. */
function monthsAround(day: Day, before: number, after: number): Day[] {
  const first = addMonths(monthOf(day), -before);
  return Array.from({ length: before + after + 1 }, (_, index) => addMonths(first, index));
}

/** Próximos looks two months ahead of today, and the months beside the one in focus are a swipe away. */
function monthsFor(today: Day, focus: Day, searching: boolean): Day[] {
  const inView = [...monthsAround(today, 1, 2), ...monthsAround(focus, 1, 1)];
  const searched = searching ? monthsAround(today, 12, 12) : [];

  return [...new Set([...inView, ...searched])].sort((a, b) => a - b);
}

async function readAllowed(reading: Reading): Promise<PhoneAgenda> {
  try {
    if (!(await calendarsAllowed())) return nothing;

    await watchCalendars();
    return await readPhone(reading);
  } catch {
    // The person can take the permission back while a read is under way.
    return nothing;
  }
}

function explainBlocked(problem: string) {
  Alert.alert(problem, 'Dale permiso en los ajustes del teléfono.', [
    { text: 'Ahora no', style: 'cancel' },
    { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
  ]);
}

export interface Phone extends Pick<PhoneReader, 'reread' | 'showChange'> {
  phone: PhoneAgenda;
  /** Asks to read the phone's calendars and shows them once allowed. */
  connect: () => Promise<void>;
  /** Asks to change the phone's calendars. Resolves to whether agenda may. */
  allowChanges: () => Promise<boolean>;
  /** Reads the events around `day` as well. */
  reach: (day: Day) => void;
}

export interface PhoneView {
  /** The calendars whose events are not needed. */
  skipped: readonly string[];
  /** Whether to read a year back and a year ahead. */
  searching: boolean;
}

/**
 * What the phone's own calendars hold, once the person allows it. Another app
 * changes them, so they are read again when the system tells of a change, or on
 * every return to this one where the system does not.
 */
export function usePhone(clock: () => number, view: PhoneView): Phone {
  const [phone, setPhone] = useState(nothing);
  const [reader] = useState(() => phoneReader(readAllowed, setPhone));
  const latest = useRef({ focus: clock(), view });

  const look = useCallback(async () => {
    const {
      focus,
      view: { skipped, searching },
    } = latest.current;

    await reader.want({ months: monthsFor(clock(), focus, searching), skipped });
  }, [reader, clock]);

  useEffect(() => {
    latest.current.view = view;
    void look();
  }, [look, view]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;

      if (!hearsChanges()) void reader.reread();
      // Today may be in another month by now.
      void look();
    });
    return () => subscription.remove();
  }, [reader, look]);

  useEffect(() => onCalendarsChange(() => void reader.reread()), [reader]);

  const connect = useCallback(async () => {
    const access = await askForCalendars();

    if (access === 'granted') await reader.reread();
    if (access === 'blocked') explainBlocked('agenda no puede ver los calendarios del teléfono');
  }, [reader]);

  const allowChanges = useCallback(async () => {
    const access = await askToChangeCalendars();

    if (access === 'blocked') {
      explainBlocked('agenda no puede cambiar los calendarios del teléfono');
    }
    return access === 'granted';
  }, []);

  const reach = useCallback(
    (day: Day) => {
      latest.current.focus = day;
      void look();
    },
    [look]
  );

  return useMemo(
    () => ({
      phone,
      connect,
      allowChanges,
      reread: reader.reread,
      showChange: reader.showChange,
      reach,
    }),
    [phone, connect, allowChanges, reader, reach]
  );
}
