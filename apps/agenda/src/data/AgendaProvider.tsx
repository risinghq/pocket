import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import type { Day } from '../calendar/dates';
import type { Agenda, StoredAgenda } from '../calendar/model';
import { scheduleReminders } from '../phone/reminders';
import { usePhone } from '../phone/usePhone';
import { actionsOn, type AgendaActions } from './actions';
import { unseen, withId, withPhone } from './phoneView';
import type { Store } from './store';

type AgendaState = AgendaActions & {
  agenda: Agenda;
  now: () => number;
  /** The calendars for reference the person is looking at, by id. Closing the app forgets them. */
  asked: ReadonlySet<string>;
  askFor: (id: string, wanted: boolean) => void;
  /** Asks to read the phone's calendars and shows them once allowed. */
  connectPhone: () => Promise<void>;
  /** Reads the phone's events around `day`. Those around today are always there. */
  reachDay: (day: Day) => void;
  /** Reads more of the phone's events while the person searches. */
  reachSearch: (searching: boolean) => void;
};

const AgendaContext = createContext<AgendaState | null>(null);

/**
 * Holds the agenda and the actions that change it. Every change and every
 * return to the app brings the reminders up to date, so the pending ones match
 * the events.
 */
export function AgendaProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [stored, setStored] = useState<StoredAgenda | null>(null);
  const [asked, setAsked] = useState<ReadonlySet<string>>(() => new Set());
  const [searching, reachSearch] = useState(false);

  const phoneCalendarShow = stored?.settings.phoneCalendarShow;
  const view = useMemo(
    () => phoneCalendarShow && { skipped: unseen(phoneCalendarShow, asked, searching), searching },
    [phoneCalendarShow, asked, searching]
  );
  const { phone, connect, allowChanges, reread, showChange, reach } = usePhone(
    store.now,
    view ?? null
  );

  const askFor = useCallback((id: string, wanted: boolean) => {
    setAsked((current) => new Set(withId([...current], id, wanted)));
  }, []);
  const actions = useMemo(
    () => actionsOn(store, setStored, { allowChanges, reread, showChange }),
    [store, allowChanges, reread, showChange]
  );

  useEffect(() => {
    let current = true;

    void store.load().then((loaded) => {
      if (current) setStored(loaded);
    });

    return () => {
      current = false;
    };
  }, [store]);

  useEffect(() => {
    if (!stored) return;

    void scheduleReminders(stored, store.now());

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void scheduleReminders(stored, store.now());
    });

    return () => subscription.remove();
  }, [stored, store]);

  const value = useMemo(
    () =>
      stored && {
        ...actions,
        agenda: withPhone(stored, phone),
        now: store.now,
        asked,
        askFor,
        connectPhone: connect,
        reachDay: reach,
        reachSearch,
      },
    [actions, stored, phone, store, asked, askFor, connect, reach]
  );
  if (!value) return null;

  return <AgendaContext.Provider value={value}>{children}</AgendaContext.Provider>;
}

export function useAgenda(): AgendaState {
  const agenda = useContext(AgendaContext);
  if (!agenda) throw new Error('useAgenda needs an AgendaProvider above it.');
  return agenda;
}
