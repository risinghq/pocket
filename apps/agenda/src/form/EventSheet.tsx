import {
  Button,
  ChipRow,
  FieldGroup,
  FieldInput,
  FieldRow,
  haptic,
  PageSheet,
  space,
  Toggle,
  useSheet,
} from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf } from '../calendar/dates';
import {
  defaultCalendar,
  isPhoneCalendar,
  type Agenda,
  type CalendarEvent,
  type EventKind,
} from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { scopesOf } from '../calendar/series';
import { longestShortName, shortened } from '../calendar/shortName';
import { useAgenda } from '../data/AgendaProvider';
import { AttachmentsField } from './AttachmentsField';
import { CalendarChips } from './CalendarChips';
import { CallCard } from './CallCard';
import { DeleteButton } from './DeleteButton';
import { DoneField } from './DoneField';
import { fieldsOf, newFields, settle } from './fields';
import { GuestsCard, withGuest } from './GuestsCard';
import { InvitationAction } from './InvitationAction';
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

/** Names the field and shows what the month will say when it stays empty. */
function shortNamePrompt(title: string): string {
  const name = shortened(title);
  return name ? `Nombre corto: ${name}` : 'Nombre corto';
}

/**
 * The calendars the form offers. An event stays on its side, agenda's or the
 * phone's, since the two do not keep the same things of it.
 */
function calendarsFor({ calendars, phone }: Agenda, kind: EventKind, edited?: CalendarEvent) {
  if (edited?.phone) return phone.calendars.filter(({ id }) => id === edited.calendarId);
  if (edited || kind !== 'event') return calendars;

  return [
    ...calendars,
    ...phone.calendars.filter(({ editable, show }) => editable && show !== 'never'),
  ];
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
  const editing = typeof target === 'number' ? null : target;

  const ownCalendar = defaultCalendar(agenda.calendars)?.id ?? '';
  const [initial] = useState(() =>
    typeof target === 'number' ? newFields(target, ownCalendar) : fieldsOf(target)
  );
  const [fields, setFields] = useState(initial);
  const [guest, setGuest] = useState<string | null>(null);
  const title = useRef<ComponentRef<typeof TextInput>>(null);
  const saving = useRef(false);
  const asking = useSheet();

  const { kind } = fields;
  const inPhone = isPhoneCalendar(fields.calendarId);
  const draft = settle({ ...fields, guests: withGuest(fields.guests, guest) });
  const unchanged = fields === initial && !guest?.trim();

  /** The phone's calendars hold only events, so another kind goes to one of agenda's. */
  function changeKind(next: EventKind) {
    const calendarId = inPhone && next !== 'event' ? ownCalendar : fields.calendarId;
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
        today={dayOf(now())}
        weekStart={agenda.settings.weekStart}
      />
      <CalendarChips
        calendars={calendarsFor(agenda, kind, editing?.event)}
        bleed={space.md}
        value={fields.calendarId}
        onChange={(calendarId) => setFields({ ...fields, calendarId })}
      />

      {kind === 'event' && !inPhone ? (
        <>
          <GuestsCard
            guests={fields.guests}
            onChange={(guests) => setFields({ ...fields, guests })}
            typing={guest}
            onType={setGuest}>
            {editing?.event.kind === 'event' ? (
              <InvitationAction event={editing.event} changed={!unchanged} />
            ) : null}
          </GuestsCard>
          <CallCard link={fields.link} onChange={(link) => setFields({ ...fields, link })} />
        </>
      ) : null}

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
        <FieldInput
          icon="reorder-three-outline"
          placeholder="Agregar descripción"
          multiline
          value={fields.notes}
          onChangeText={(notes) => setFields({ ...fields, notes })}
        />
        {inPhone ? null : (
          <AttachmentsField
            attachments={fields.attachments}
            onChange={(change) =>
              setFields((current) => ({ ...current, attachments: change(current.attachments) }))
            }
          />
        )}
      </FieldGroup>

      <FieldGroup>
        {inPhone ? null : (
          <FieldInput
            icon="pricetag-outline"
            placeholder={shortNamePrompt(fields.title)}
            maxLength={longestShortName}
            value={fields.shortName}
            onChangeText={(shortName) => setFields({ ...fields, shortName })}
          />
        )}
        {kind === 'event' ? (
          <FieldRow
            icon="briefcase-outline"
            title="Mostrar como ocupado"
            trailing={
              <Toggle
                label="Mostrar como ocupado"
                value={fields.busy}
                onChange={(busy) => setFields({ ...fields, busy })}
              />
            }
          />
        ) : null}
      </FieldGroup>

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
