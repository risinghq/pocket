import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Alert, AppState } from 'react-native';
import type { Day } from '../calendar/dates';
import {
  isPhoneCalendar,
  type Agenda,
  type CalendarEvent,
  type EventDraft,
  type Mark,
  type PhoneAgenda,
  type Settings,
  type Showing,
  type StoredAgenda,
} from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { followingDraft, onSeries, type Scope } from '../calendar/series';
import { usePhone, type Phone } from '../phone/usePhone';
import {
  addToPhone,
  changeInPhone,
  deleteFromPhone,
  GuestsError,
  type PhoneChange,
} from '../phone/writePhone';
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
  deleteCalendar: (id: string, heirId: string) => Promise<boolean>;
  /** Changes where calendars show, agenda's own and the phone's, by id. */
  showCalendars: (changes: Readonly<Record<string, Showing>>) => Promise<boolean>;
  /** Lets agenda change a calendar of the phone, once the system allows it, or stops it. */
  editPhoneCalendar: (id: string, editable: boolean) => Promise<boolean>;
  updateSettings: (change: Partial<Settings>) => Promise<boolean>;
  /** Puts the agenda of a backup in place of everything stored. */
  replaceAll: (agenda: StoredAgenda) => Promise<boolean>;
}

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

function withPhone(stored: StoredAgenda, phone: PhoneAgenda): Agenda {
  const { phoneCalendarShow, editablePhoneCalendars } = stored.settings;
  const picked = new Set(editablePhoneCalendars);

  const calendars = phone.calendars.map((calendar) => ({
    ...calendar,
    show: phoneCalendarShow[calendar.id] ?? calendar.show,
    editable: calendar.writable && picked.has(calendar.id),
  }));
  const editable = new Set(calendars.filter((each) => each.editable).map(({ id }) => id));

  const events = phone.events.map((event): CalendarEvent => {
    if (!event.phone?.editable || editable.has(event.calendarId)) return event;
    return { ...event, phone: { ...event.phone, editable: false } };
  });

  return { ...stored, phone: { ...phone, calendars, events } };
}

/** `ids` with `id` in it or out of it. */
function withId(ids: readonly string[], id: string, included: boolean): string[] {
  const others = ids.filter((other) => other !== id);
  return included ? [...others, id] : others;
}

/** The phone's calendars whose events no view needs now. A search looks through those for reference. */
function unseen(
  shows: Readonly<Record<string, Showing>>,
  asked: ReadonlySet<string>,
  searching: boolean
): string[] {
  return Object.entries(shows)
    .filter(([id, show]) => show === 'never' || (show === 'asked' && !searching && !asked.has(id)))
    .map(([id]) => id);
}

function explainUnsaved(error: unknown) {
  if (error instanceof GuestsError) {
    Alert.alert(
      'Este evento tiene invitados',
      'Cámbialo en la app de calendario del teléfono para que se enteren.'
    );
    return;
  }
  Alert.alert('No se pudo guardar el cambio', 'Inténtalo de nuevo.');
}

type PhoneAccess = Pick<Phone, 'allowChanges' | 'reread' | 'showChange'>;

function actionsOn(
  store: Store,
  show: (stored: StoredAgenda) => void,
  { allowChanges, reread, showChange }: PhoneAccess
): AgendaActions {
  async function change(writing: Promise<unknown>): Promise<boolean> {
    try {
      await writing;
      show(await store.load());
      return true;
    } catch (error) {
      explainUnsaved(error);
      return false;
    }
  }

  async function changePhone(write: () => Promise<PhoneChange>): Promise<boolean> {
    if (!(await allowChanges())) return false;

    try {
      showChange(await write());
      return true;
    } catch (error) {
      explainUnsaved(error);
      // Another app may have changed or deleted the event since it was read.
      void reread();
      return false;
    }
  }

  async function editPhoneCalendar(id: string, editable: boolean): Promise<boolean> {
    if (editable && !(await allowChanges())) return false;

    const { settings } = await store.load();
    const editablePhoneCalendars = withId(settings.editablePhoneCalendars, id, editable);
    return change(store.updateSettings({ editablePhoneCalendars }));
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
    addEvent: (draft) =>
      isPhoneCalendar(draft.calendarId)
        ? changePhone(() => addToPhone(draft))
        : saved([draft], store.addEvent(draft)),
    editEvent: (draft, edited, scope) =>
      edited.event.phone
        ? changePhone(() => changeInPhone(edited.event, draft))
        : saved([draft], writeEdit(draft, edited, scope)),
    deleteEvent: (occurrence, scope) =>
      occurrence.event.phone
        ? changePhone(() => deleteFromPhone(occurrence.event))
        : change(erase(occurrence, scope)),
    markOccurrence: (eventId, index, mark) => change(store.markOccurrence(eventId, index, mark)),
    saveCalendar: (draft, id) =>
      change(id ? store.updateCalendar(id, draft) : store.addCalendar(draft)),
    deleteCalendar: (id, heirId) => change(store.deleteCalendar(id, heirId)),
    showCalendars: (changes) => change(store.showCalendars(changes)),
    editPhoneCalendar,
    updateSettings: (settings) => change(store.updateSettings(settings)),
    replaceAll: (agenda) => saved(agenda.events, store.replaceAll(agenda)),
  };
}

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
