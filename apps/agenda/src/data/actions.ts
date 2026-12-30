import { Alert } from 'react-native';
import {
  isPhoneCalendar,
  type EventDraft,
  type Mark,
  type Settings,
  type Showing,
  type StoredAgenda,
} from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { followingDraft, onSeries, type Scope } from '../calendar/series';
import { allowNotifications, askExactAlarms, lacksExactAlarms } from '../phone/reminders';
import type { Phone } from '../phone/usePhone';
import {
  addToPhone,
  changeInPhone,
  deleteFromPhone,
  GuestsError,
  type PhoneChange,
} from '../phone/writePhone';
import { withId } from './phoneView';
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
  /** Starts new events in a calendar. One of the phone's becomes agenda's to change. */
  sendNewEventsTo: (id: string) => Promise<boolean>;
  updateSettings: (change: Partial<Settings>) => Promise<boolean>;
  /** Puts the agenda of a backup in place of everything stored. */
  replaceAll: (agenda: StoredAgenda) => Promise<boolean>;
}

type PhoneAccess = Pick<Phone, 'allowChanges' | 'reread' | 'showChange'>;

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

/** The actions over a store and the phone's calendars. `show` takes what the store holds after each. */
export function actionsOn(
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

  async function sendNewEventsTo(id: string): Promise<boolean> {
    if (!isPhoneCalendar(id)) return change(store.updateSettings({ newEventsIn: id }));
    if (!(await allowChanges())) return false;

    const { settings } = await store.load();
    const editablePhoneCalendars = withId(settings.editablePhoneCalendars, id, true);
    return change(store.updateSettings({ newEventsIn: id, editablePhoneCalendars }));
  }

  async function askForReminders() {
    const allowed = await allowNotifications();
    const { settings } = await store.load();
    if (!settings.notificationsAsked) {
      await change(store.updateSettings({ notificationsAsked: true }));
    }

    if (!allowed || settings.exactAlarmsAsked || !(await lacksExactAlarms())) return;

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
    sendNewEventsTo,
    updateSettings: (settings) => change(store.updateSettings(settings)),
    replaceAll: (agenda) => saved(agenda.events, store.replaceAll(agenda)),
  };
}
