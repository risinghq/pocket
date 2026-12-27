import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { monthFields, type Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { askForCalendars, calendarsAllowed, readPhone } from './phoneCalendars';

const nothing: PhoneAgenda = { connected: false, calendars: [], events: [] };

type Years = { first: number; last: number };

/** Adds the year of `day` and the ones beside it, so a view near New Year is complete. */
function widen({ first, last }: Years, day: Day): Years {
  const { year } = monthFields(day);
  return { first: Math.min(first, year - 1), last: Math.max(last, year + 1) };
}

function explainBlocked() {
  Alert.alert(
    'agenda no puede ver los calendarios del teléfono',
    'Dale permiso en los ajustes del teléfono.',
    [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
    ]
  );
}

export interface Phone {
  phone: PhoneAgenda;
  /** Asks to read the phone's calendars and shows them once allowed. */
  connect: () => Promise<void>;
  /** Reads the events around `day` as well. */
  reach: (day: Day) => void;
}

/**
 * What the phone's own calendars hold, once the person allows it. Another app
 * changes them, so they are read again on every return to this one.
 */
export function usePhone(today: Day): Phone {
  const [phone, setPhone] = useState(nothing);
  const [years, setYears] = useState(() => widen({ first: Infinity, last: -Infinity }, today));

  useEffect(() => {
    let latest = 0;

    async function refresh() {
      latest += 1;
      const turn = latest;

      const read = (await calendarsAllowed()) ? await readPhone(years.first, years.last) : nothing;
      if (turn === latest) setPhone(read);
    }

    // The person can take the permission back while a read is under way.
    const update = () => void refresh().catch(() => setPhone(nothing));

    update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });

    return () => {
      latest = -1;
      subscription.remove();
    };
  }, [years]);

  const connect = useCallback(async () => {
    const access = await askForCalendars();

    // The same years in a new object are read again, now with permission.
    if (access === 'granted') setYears((current) => ({ ...current }));
    if (access === 'blocked') explainBlocked();
  }, []);

  const reach = useCallback((day: Day) => {
    setYears((current) => {
      const next = widen(current, day);
      return next.first === current.first && next.last === current.last ? current : next;
    });
  }, []);

  return useMemo(() => ({ phone, connect, reach }), [phone, connect, reach]);
}
