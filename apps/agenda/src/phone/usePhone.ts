import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { monthFields, type Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { askForCalendars, calendarsAllowed, readPhone } from './phoneCalendars';
import { askToChangeCalendars, type PhoneChange } from './writePhone';

const nothing: PhoneAgenda = { connected: false, calendars: [], events: [] };

type Years = { first: number; last: number };

/** Adds the year of `day` and the ones beside it, so a view near New Year is complete. */
function widen({ first, last }: Years, day: Day): Years {
  const { year } = monthFields(day);
  return { first: Math.min(first, year - 1), last: Math.max(last, year + 1) };
}

async function readAllowed({ first, last }: Years): Promise<PhoneAgenda> {
  return (await calendarsAllowed()) ? readPhone(first, last) : nothing;
}

function explainBlocked(problem: string) {
  Alert.alert(problem, 'Dale permiso en los ajustes del teléfono.', [
    { text: 'Ahora no', style: 'cancel' },
    { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
  ]);
}

export interface Phone {
  phone: PhoneAgenda;
  /** Asks to read the phone's calendars and shows them once allowed. */
  connect: () => Promise<void>;
  /** Asks to change the phone's calendars. Resolves to whether agenda may. */
  allowChanges: () => Promise<boolean>;
  /** Reads the calendars again. Resolves once the events on screen are the new ones. */
  reread: () => Promise<void>;
  /** Shows a change agenda made, without the seconds that reading every event can take. */
  showChange: (change: PhoneChange) => void;
  /** Reads the events around `day` as well. */
  reach: (day: Day) => void;
}

/**
 * What the phone's own calendars hold, once the person allows it. Another app
 * changes them, so they are read again on every return to this one.
 */
export function usePhone(today: Day): Phone {
  const [phone, setPhone] = useState(nothing);
  const [firstYears] = useState(() => widen({ first: Infinity, last: -Infinity }, today));
  const years = useRef(firstYears);
  const latest = useRef(0);
  const shown = useRef(0);

  const reread = useCallback(async () => {
    latest.current += 1;
    const turn = latest.current;

    // The person can take the permission back while a read is under way.
    const read = await readAllowed(years.current).catch(() => nothing);
    if (turn !== latest.current) return;

    shown.current = turn;
    setPhone(read);
  }, []);

  const showChange = useCallback(
    ({ phoneId, event }: PhoneChange) => {
      setPhone((current) => {
        const others = current.events.filter((each) => each.phone?.id !== phoneId);
        return { ...current, events: event ? [...others, event] : others };
      });

      // A read under way may have passed the event before it changed.
      if (shown.current !== latest.current) void reread();
    },
    [reread]
  );

  useEffect(() => {
    void reread();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reread();
    });
    return () => subscription.remove();
  }, [reread]);

  const connect = useCallback(async () => {
    const access = await askForCalendars();

    if (access === 'granted') await reread();
    if (access === 'blocked') explainBlocked('agenda no puede ver los calendarios del teléfono');
  }, [reread]);

  const allowChanges = useCallback(async () => {
    const access = await askToChangeCalendars();

    if (access === 'blocked') {
      explainBlocked('agenda no puede cambiar los calendarios del teléfono');
    }
    return access === 'granted';
  }, []);

  const reach = useCallback(
    (day: Day) => {
      const { first, last } = years.current;
      const next = widen(years.current, day);
      if (next.first === first && next.last === last) return;

      years.current = next;
      void reread();
    },
    [reread]
  );

  return useMemo(
    () => ({ phone, connect, allowChanges, reread, showChange, reach }),
    [phone, connect, allowChanges, reread, showChange, reach]
  );
}
