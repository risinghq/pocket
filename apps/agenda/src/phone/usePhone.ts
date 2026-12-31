import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import type { Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { hearsChanges } from './calendarChanges';
import { monthsFor, type OpenPhone } from './openPhone';
import { askForCalendars } from './phoneCalendars';
import type { PhoneReader } from './phoneReader';
import { askToChangeCalendars } from './writePhone';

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
export function usePhone(reader: OpenPhone, clock: () => number, view: PhoneView): Phone {
  const phone = useSyncExternalStore(reader.subscribe, reader.current);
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

  useEffect(() => reader.close, [reader]);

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
