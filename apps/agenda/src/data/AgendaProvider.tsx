import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';
import type { Agenda, EventDraft, Mark, Settings } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { onSeries } from '../calendar/series';
import {
  allowNotifications,
  askExactAlarms,
  lacksExactAlarms,
  scheduleReminders,
} from '../reminders';
import type { CalendarDraft, Store } from './store';

/** Each action resolves to whether the change was kept. The person has been told when it was not. */
export interface AgendaActions {
  /** Adds the event, or changes the one `edited` belongs to. */
  saveEvent: (draft: EventDraft, edited?: Occurrence | null) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;
  markOccurrence: (eventId: string, index: number, mark: Mark | null) => Promise<boolean>;
  saveCalendar: (draft: CalendarDraft, id?: string) => Promise<boolean>;
  hideCalendar: (id: string, hidden: boolean) => Promise<boolean>;
  deleteCalendar: (id: string, heirId: string) => Promise<boolean>;
  updateSettings: (change: Partial<Settings>) => Promise<boolean>;
}

type AgendaState = AgendaActions & { agenda: Agenda; now: () => number };

const AgendaContext = createContext<AgendaState | null>(null);

function actionsOn(store: Store, show: (agenda: Agenda) => void): AgendaActions {
  async function change(writing: Promise<unknown>): Promise<boolean> {
    try {
      await writing;
      show(await store.load());
      return true;
    } catch {
      Alert.alert('No se pudo guardar el cambio', 'Inténtalo de nuevo.');
      return false;
    }
  }

  async function askForReminders() {
    if (!(await allowNotifications()) || !(await lacksExactAlarms())) return;

    const { settings } = await store.load();
    if (settings.exactAlarmsAsked) return;

    // Android can end the app while its settings are open, so the note goes first.
    await store.updateSettings({ exactAlarmsAsked: true });
    await askExactAlarms();
  }

  function write(draft: EventDraft, edited?: Occurrence | null) {
    if (!edited) return store.addEvent(draft);

    const { event, index } = edited;
    return store.updateEvent(event.id, onSeries(draft, event, edited), index);
  }

  return {
    async saveEvent(draft, edited) {
      const kept = await change(write(draft, edited));
      if (kept && draft.reminder !== null) void askForReminders();

      return kept;
    },
    deleteEvent: (id) => change(store.deleteEvent(id)),
    markOccurrence: (eventId, index, mark) => change(store.markOccurrence(eventId, index, mark)),
    saveCalendar: (draft, id) =>
      change(id ? store.updateCalendar(id, draft) : store.addCalendar(draft)),
    hideCalendar: (id, hidden) => change(store.hideCalendar(id, hidden)),
    deleteCalendar: (id, heirId) => change(store.deleteCalendar(id, heirId)),
    updateSettings: (settings) => change(store.updateSettings(settings)),
  };
}

/**
 * Holds the agenda and the actions that change it. Every change and every
 * return to the app schedules the reminders again, so the pending ones match
 * the events.
 */
export function AgendaProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const actions = useMemo(() => actionsOn(store, setAgenda), [store]);

  useEffect(() => {
    let current = true;

    void store.load().then((loaded) => {
      if (current) setAgenda(loaded);
    });

    return () => {
      current = false;
    };
  }, [store]);

  useEffect(() => {
    if (!agenda) return;

    void scheduleReminders(agenda, store.now());

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void scheduleReminders(agenda, store.now());
    });

    return () => subscription.remove();
  }, [agenda, store]);

  const value = useMemo(
    () => agenda && { ...actions, agenda, now: store.now },
    [actions, agenda, store]
  );
  if (!value) return null;

  return <AgendaContext.Provider value={value}>{children}</AgendaContext.Provider>;
}

export function useAgenda(): AgendaState {
  const agenda = useContext(AgendaContext);
  if (!agenda) throw new Error('useAgenda needs an AgendaProvider above it.');
  return agenda;
}
