import {
  Button,
  Chip,
  ChipRow,
  FieldGroup,
  FieldInput,
  FieldRow,
  haptic,
  PageSheet,
  space,
  Toggle,
  toneColors,
  useSheet,
  useTheme,
} from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Linking, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf } from '../calendar/dates';
import { webAddress } from '../calendar/invitation';
import { defaultCalendar, type EventKind } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { scopesOf } from '../calendar/series';
import { useAgenda } from '../data/AgendaProvider';
import { AttachmentsField } from './AttachmentsField';
import { DeleteButton } from './DeleteButton';
import { fieldsOf, newFields, settle, type Fields } from './fields';
import { GuestsCard, withGuest } from './GuestsCard';
import { InvitationAction } from './InvitationAction';
import { ReminderField } from './ReminderField';
import { ScopeSheet } from './ScopeSheet';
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

  const [initial] = useState(() =>
    typeof target === 'number'
      ? newFields(target, defaultCalendar(agenda.calendars)?.id ?? '')
      : fieldsOf(target)
  );
  const [fields, setFields] = useState(initial);
  const [guest, setGuest] = useState<string | null>(null);
  const title = useRef<ComponentRef<typeof TextInput>>(null);
  const saving = useRef(false);
  const asking = useSheet();

  const { kind } = fields;
  const draft = settle({ ...fields, guests: withGuest(fields.guests, guest) });
  const unchanged = fields === initial && !guest?.trim();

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
      <ChipRow
        label="Tipo"
        options={kinds}
        value={kind}
        onChange={(next) => setFields({ ...fields, kind: next })}
      />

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
        value={fields.calendarId}
        onChange={(calendarId) => setFields({ ...fields, calendarId })}
      />

      {kind === 'event' ? (
        <>
          <GuestsCard
            guests={fields.guests}
            onChange={(guests) => setFields({ ...fields, guests })}
            typing={guest}
            onType={setGuest}
          />
          <FieldGroup>
            <LinkField
              value={fields.link}
              saved={initial.link}
              onChange={(link) => setFields({ ...fields, link })}
            />
            {editing?.event.kind === 'event' ? (
              <InvitationAction event={editing.event} changed={!unchanged} />
            ) : null}
          </FieldGroup>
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
          value={draft.reminder}
          allDay={draft.allDay}
          onChange={(reminder) => setFields({ ...fields, reminder })}
        />
        <FieldInput
          icon="reorder-three-outline"
          placeholder="Agregar descripción"
          multiline
          value={fields.notes}
          onChangeText={(notes) => setFields({ ...fields, notes })}
        />
        <AttachmentsField
          attachments={fields.attachments}
          onChange={(change) =>
            setFields((current) => ({ ...current, attachments: change(current.attachments) }))
          }
        />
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
          <DeleteButton occurrence={editing} onDeleted={onClose} />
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

type TitleInputProps = {
  ref: React.Ref<ComponentRef<typeof TextInput>>;
  placeholder: string;
  value: Fields['title'];
  onChange: (title: string) => void;
};

function TitleInput({ ref, placeholder, value, onChange }: TitleInputProps) {
  const { colors, textStyle } = useTheme();

  // With a line height, Android draws a multiline placeholder over the top edge.
  const { lineHeight: _, ...text } = textStyle('largeTitle', 'medium');

  return (
    <TextInput
      ref={ref}
      accessibilityLabel="Título"
      placeholder={placeholder}
      placeholderTextColor={colors.textFaint}
      selectionColor={colors.accent}
      value={value}
      onChangeText={onChange}
      multiline
      submitBehavior="blurAndSubmit"
      returnKeyType="done"
      style={[styles.title, text, { color: colors.text }]}
    />
  );
}

function CalendarChips({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { scheme } = useTheme();
  const { agenda } = useAgenda();

  const options = agenda.calendars.map(({ id, name, tone }) => ({
    value: id,
    label: name,
    dot: toneColors(tone, scheme).dot,
  }));

  return (
    <ChipRow
      label="Calendario"
      bleed={space.md}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}

function DoneField({ occurrence }: { occurrence: Occurrence }) {
  const { markOccurrence } = useAgenda();
  const [done, setDone] = useState(occurrence.done);

  function change(next: boolean) {
    setDone(next);
    void markOccurrence(occurrence.event.id, occurrence.index, next ? 'done' : null);
  }

  return (
    <FieldGroup>
      <FieldRow
        icon="checkmark-circle-outline"
        title="Hecha"
        trailing={<Toggle label="Hecha" value={done} onChange={change} />}
      />
    </FieldGroup>
  );
}

type LinkFieldProps = {
  value: string;
  /** The link the event already has, which can be opened. */
  saved: string;
  onChange: (link: string) => void;
};

function LinkField({ value, saved, onChange }: LinkFieldProps) {
  function open() {
    Linking.openURL(webAddress(saved)).catch(() => {
      Alert.alert('No se pudo abrir el enlace', saved);
    });
  }

  return (
    <View style={styles.link}>
      <View style={styles.linkInput}>
        <FieldInput
          icon="videocam-outline"
          placeholder="Agregar videollamada"
          value={value}
          onChangeText={onChange}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
        />
      </View>
      {saved && value === saved ? <Chip label="Unirse" selected onPress={open} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: space.sm, paddingVertical: space.xs, includeFontPadding: false },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  linkInput: { flex: 1 },
});
