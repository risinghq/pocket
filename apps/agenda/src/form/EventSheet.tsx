import {
  Button,
  ChipRow,
  FieldGroup,
  FieldInput,
  FieldRow,
  haptic,
  PageSheet,
  space,
  useSheet,
} from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf } from '../calendar/dates';
import {
  calendarForNew,
  calendarsForNew,
  defaultCalendar,
  isPhoneCalendar,
  type Agenda,
  type CalendarEvent,
  type EventKind,
} from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { scopesOf } from '../calendar/series';
import { useAgenda } from '../data/AgendaProvider';
import { DoneField } from '../event/DoneField';
import { useNotificationAccess } from '../phone/useNotificationAccess';
import { CalendarChips } from './CalendarChips';
import { DeleteButton } from './DeleteButton';
import { fieldsOf, newFields, settle } from './fields';
import { withGuest } from './GuestsCard';
import { hasMoreOptions, MoreOptions } from './MoreOptions';
import { NotificationsOff } from './NotificationsOff';
import { ReminderField } from './ReminderField';
import { ScopeSheet } from './ScopeSheet';
import { TitleInput } from './TitleInput';
import { WhenCard } from './WhenCard';

const kinds: { value: EventKind; label: string }[] = [
  { value: 'event', label: 'Evento' },
  { value: 'task', label: 'Tarea' },
  { value: 'birthday', label: 'Cumpleaños' },
];

const titlePrompts: Record<EventKind, string> = {
  event: 'Título',
  task: 'Qué hay que hacer',
  birthday: 'Quién cumple años',
};

const headings: Record<EventKind, { add: string; edit: string }> = {
  event: { add: 'Nuevo evento', edit: 'Editar evento' },
  task: { add: 'Nueva tarea', edit: 'Editar tarea' },
  birthday: { add: 'Nuevo cumpleaños', edit: 'Editar cumpleaños' },
};

/** What waits under "Más opciones" for an event of agenda's. */
const moreLabels: Record<EventKind, string> = {
  event: 'Invitados, videollamada, notas',
  task: 'Notas, archivos',
  birthday: 'Notas, archivos',
};

/**
 * The calendars the form offers. An event stays on its side, agenda's or the
 * phone's, since the two do not keep the same things of it. A new one is offered
 * first the calendar it starts in.
 */
function calendarsFor(agenda: Agenda, kind: EventKind, edited?: CalendarEvent) {
  if (edited?.phone) return agenda.phone.calendars.filter(({ id }) => id === edited.calendarId);
  if (edited || kind !== 'event') return agenda.calendars;

  const home = calendarForNew(agenda);
  const others = calendarsForNew(agenda).filter(({ id }) => id !== home?.id);
  return home ? [home, ...others] : others;
}

export type EventSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** The occurrence to edit, or when a new event starts. */
  target: Occurrence | number;
};

/** The form of an event, a task or a birthday. */
export function EventSheet({ visible, onClose, target }: EventSheetProps) {
  const { agenda, now, addEvent, editEvent } = useAgenda();
  const insets = useSafeAreaInsets();
  const access = useNotificationAccess();
  const editing = typeof target === 'number' ? null : target;

  const ownCalendar = defaultCalendar(agenda.calendars);
  const [initial] = useState(() =>
    typeof target === 'number'
      ? newFields(target, calendarForNew(agenda)?.id ?? '')
      : fieldsOf(target)
  );
  const [fields, setFields] = useState(initial);
  const [guest, setGuest] = useState<string | null>(null);
  const [more, setMore] = useState(() => hasMoreOptions(initial));
  const title = useRef<ComponentRef<typeof TextInput>>(null);
  const saving = useRef(false);
  const asking = useSheet();

  const { kind } = fields;
  const inPhone = isPhoneCalendar(fields.calendarId);
  const draft = settle({ ...fields, guests: withGuest(fields.guests, guest) });
  const unchanged = fields === initial && !guest?.trim();

  // The app of the phone's calendars gives the reminders of their events.
  const silent =
    !inPhone && draft.reminders.length > 0 && agenda.settings.notificationsAsked && !access.allowed;

  /** The phone's calendars hold only events, so another kind goes to one of agenda's. */
  function changeKind(next: EventKind) {
    const calendarId = inPhone && next !== 'event' ? (ownCalendar?.id ?? '') : fields.calendarId;
    setFields({ ...fields, kind: next, calendarId });
  }

  function close() {
    if (unchanged) {
      onClose();
      return;
    }

    Alert.alert('¿Descartar los cambios?', undefined, [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: onClose },
    ]);
  }

  function save() {
    // The button stays under the finger while the sheet slides away.
    if (saving.current) return;

    if (!editing) {
      void write(addEvent(draft));
    } else if (unchanged) {
      onClose();
    } else if (scopesOf(editing, draft).length > 1) {
      asking.show();
    } else {
      void write(editEvent(draft, editing, 'all'));
    }
  }

  async function write(writing: Promise<boolean>) {
    saving.current = true;

    if (!(await writing)) {
      saving.current = false;
      return;
    }

    haptic('success');
    onClose();
  }

  return (
    <PageSheet
      visible={visible}
      onClose={close}
      onShown={() => {
        if (!editing) title.current?.focus();
      }}
      title={editing ? headings[kind].edit : headings[kind].add}
      action={<Button label="Guardar" size="small" disabled={draft.title === ''} onPress={save} />}
      topInset={insets.top}
      bottomInset={insets.bottom}>
      <TitleInput
        ref={title}
        placeholder={titlePrompts[kind]}
        value={fields.title}
        onChange={(text) => setFields({ ...fields, title: text })}
      />
      {editing?.event.phone ? null : (
        <ChipRow label="Tipo" options={kinds} value={kind} onChange={changeKind} />
      )}

      {editing?.event.kind === 'task' && kind === 'task' ? (
        <DoneField occurrence={editing} />
      ) : null}

      <WhenCard
        fields={fields}
        onChange={setFields}
        repeatHome={editing ? undefined : ownCalendar}
        today={dayOf(now())}
        weekStart={agenda.settings.weekStart}
      />
      <CalendarChips
        calendars={calendarsFor(agenda, kind, editing?.event)}
        bleed={space.md}
        value={fields.calendarId}
        onChange={(calendarId) => setFields({ ...fields, calendarId })}
      />

      <FieldGroup>
        {kind === 'event' ? (
          <FieldInput
            icon="location-outline"
            placeholder="Agregar lugar"
            value={fields.location}
            onChangeText={(location) => setFields({ ...fields, location })}
          />
        ) : null}
        <ReminderField
          value={draft.reminders}
          allDay={draft.allDay}
          onChange={(reminders) => setFields({ ...fields, reminders })}
        />
        {silent ? <NotificationsOff onTurnOn={access.turnOn} /> : null}
        {more ? null : (
          <FieldRow
            icon="ellipsis-horizontal"
            title="Más opciones"
            subtitle={inPhone ? 'Notas, zona horaria' : moreLabels[kind]}
            onPress={() => setMore(true)}
          />
        )}
      </FieldGroup>

      {more ? (
        <MoreOptions
          fields={fields}
          onChange={setFields}
          draft={draft}
          guest={guest}
          onGuest={setGuest}
          edited={editing?.event}
          changed={!unchanged}
        />
      ) : null}

      {editing ? (
        <>
          <View style={styles.delete}>
            <DeleteButton occurrence={editing} onDeleted={onClose} />
          </View>
          <ScopeSheet
            visible={asking.open}
            onClose={asking.hide}
            scopes={scopesOf(editing, draft)}
            onChoose={(scope) => {
              asking.hide();
              void write(editEvent(draft, editing, scope));
            }}
          />
        </>
      ) : null}
    </PageSheet>
  );
}

const styles = StyleSheet.create({
  delete: { alignItems: 'center', paddingTop: space.sm },
});
