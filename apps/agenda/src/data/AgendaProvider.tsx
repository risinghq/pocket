import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';
import { dayOf, type Day } from '../calendar/dates';
import type {
  Agenda,
  EventDraft,
  Mark,
  PhoneAgenda,
  Settings,
  StoredAgenda,
} from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { followingDraft, onSeries, type Scope } from '../calendar/series';
import { usePhone } from '../phone/usePhone';
import {
  allowNotifications,
  askExactAlarms,
  lacksExactAlarms,
  scheduleReminders,
} from '../reminders';
import type { CalendarDraft, Store } from './store';

/** Each action resolves to whether the change was kept. The person has been told when it was not. */
export interface AgendaActions {
  addEvent: (draft: EventDraft) => Promise<boolean>;
  /** Changes the event `edited` belongs to, as far as `scope` reaches from it. */
  editEvent: (draft: EventDraft, edited: Occurrence, scope: Scope) => Promise<boolean>;
  deleteEvent: (occurrence: Occurrence, scope: Scope) => Promise<boolean>;
  markOccurrence: (eventId: string, index: number, mark: Mark | null) => Promise<boolean>;
  saveCalendar: (draft: CalendarDraft, id?: string) => Promise<boolean>;
  hideCalendar: (id: string, hidden: boolean) => Promise<boolean>;
  deleteCalendar: (id: string, heirId: string) => Promise<boolean>;
  updateSettings: (change: Partial<Settings>) => Promise<boolean>;
  /** Puts the agenda of a backup in place of everything stored. */
  replaceAll: (agenda: StoredAgenda) => Promise<boolean>;
}

type AgendaState = AgendaActions & {
  agenda: Agenda;
  now: () => number;
  /** Asks to read the phone's calendars and shows them once allowed. */
  connectPhone: () => Promise<void>;
  /** Reads the phone's events around `day`. Those around today are always there. */
  reachDay: (day: Day) => void;
};

const AgendaContext = createContext<AgendaState | null>(null);

function withPhone(stored: StoredAgenda, phone: PhoneAgenda): Agenda {
  const hidden = new Set(stored.settings.hiddenPhoneCalendars);
  const calendars = phone.calendars.map((calendar) => ({
    ...calendar,
    hidden: hidden.has(calendar.id),
  }));

  return { ...stored, phone: { ...phone, calendars } };
}

function actionsOn(store: Store, show: (stored: StoredAgenda) => void): AgendaActions {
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

  function writeEdit(draft: EventDraft, edited: Occurrence, scope: Scope): Promise<void> {
    const { event, index } = edited;

    if (scope === 'one') return store.detachOccurrence(event.id, index, draft);
    if (scope === 'following') {
      return store.splitSeries(event.id, index, followingDraft(draft, edited));
    }
    return store.updateEvent(event.id, onSeries(draft, event, edited), index);
  }

  function erase({ event, index }: Occurrence, scope: Scope): Promise<void> {
    if (scope === 'one') return store.markOccurrence(event.id, index, 'skipped');
    if (scope === 'following') return store.endSeries(event.id, index);
    return store.deleteEvent(event.id);
  }

  async function saved(drafts: EventDraft[], writing: Promise<unknown>): Promise<boolean> {
    const kept = await change(writing);
    if (kept && drafts.some(({ reminders }) => reminders.length > 0)) void askForReminders();

    return kept;
  }

  return {
    addEvent: (draft) => saved([draft], store.addEvent(draft)),
    editEvent: (draft, edited, scope) => saved([draft], writeEdit(draft, edited, scope)),
    deleteEvent: (occurrence, scope) => change(erase(occurrence, scope)),
    markOccurrence: (eventId, index, mark) => change(store.markOccurrence(eventId, index, mark)),
    saveCalendar: (draft, id) =>
      change(id ? store.updateCalendar(id, draft) : store.addCalendar(draft)),
    hideCalendar: (id, hidden) => change(store.hideCalendar(id, hidden)),
    deleteCalendar: (id, heirId) => change(store.deleteCalendar(id, heirId)),
    updateSettings: (settings) => change(store.updateSettings(settings)),
    replaceAll: (agenda) => saved(agenda.events, store.replaceAll(agenda)),
  };
}

/**
 * Holds the agenda and the actions that change it. Every change and every
 * return to the app schedules the reminders again, so the pending ones match
 * the events.
 */
export function AgendaProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [stored, setStored] = useState<StoredAgenda | null>(null);
  const actions = useMemo(() => actionsOn(store, setStored), [store]);
  const { phone, connect, reach } = usePhone(dayOf(store.now()));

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
        connectPhone: connect,
        reachDay: reach,
      },
    [actions, stored, phone, store, connect, reach]
  );
  if (!value) return null;

  return <AgendaContext.Provider value={value}>{children}</AgendaContext.Provider>;
}

export function useAgenda(): AgendaState {
  const agenda = useContext(AgendaContext);
  if (!agenda) throw new Error('useAgenda needs an AgendaProvider above it.');
  return agenda;
}
