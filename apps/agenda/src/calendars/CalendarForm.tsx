import {
  Button,
  FieldGroup,
  FieldInput,
  PressableScale,
  radii,
  space,
  toneColors,
  toneNames,
  useTheme,
  type Tone,
} from '@rising/ui';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { defaultCalendar, type Calendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { ReferenceField } from './ReferenceField';

const toneLabels: Record<Tone, string> = {
  sky: 'Celeste',
  blue: 'Azul',
  green: 'Verde',
  red: 'Rojo',
  lavender: 'Lavanda',
  purple: 'Morado',
  orange: 'Naranja',
  grey: 'Gris',
};

export type CalendarFormProps = {
  /** Null for a new one. */
  calendar: Calendar | null;
  onDone: () => void;
};

export function CalendarForm({ calendar, onDone }: CalendarFormProps) {
  const { agenda, saveCalendar, deleteCalendar, showCalendars } = useAgenda();
  const [name, setName] = useState(calendar?.name ?? '');
  const [tone, setTone] = useState<Tone>(calendar?.tone ?? 'purple');
  const saving = useRef(false);

  // Its events move to another calendar, so the last one stays.
  const heir = defaultCalendar(agenda.calendars.filter(({ id }) => id !== calendar?.id));

  async function save() {
    if (saving.current) return;
    saving.current = true;

    if (await saveCalendar({ name: name.trim(), tone }, calendar?.id)) onDone();
    saving.current = false;
  }

  function confirmDelete(removed: Calendar, next: Calendar) {
    Alert.alert(`¿Eliminar «${removed.name}»?`, `Sus eventos pasan a ${next.name}.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          if (await deleteCalendar(removed.id, next.id)) onDone();
        },
      },
    ]);
  }

  return (
    <View style={styles.form}>
      <FieldGroup>
        <FieldInput
          icon="pricetag-outline"
          placeholder="Nombre del calendario"
          value={name}
          onChangeText={setName}
          autoCapitalize="sentences"
        />
      </FieldGroup>
      <ToneChoice value={tone} onChange={setTone} />
      {calendar ? (
        <FieldGroup>
          <ReferenceField
            value={calendar.show === 'asked'}
            disabled={calendar.show === 'never'}
            onChange={(asked) => void showCalendars({ [calendar.id]: asked ? 'asked' : 'always' })}
          />
        </FieldGroup>
      ) : null}
      <Button label="Guardar" disabled={name.trim() === ''} onPress={() => void save()} />
      {calendar && heir ? (
        <Button
          label="Eliminar calendario"
          variant="plain"
          onPress={() => confirmDelete(calendar, heir)}
        />
      ) : null}
    </View>
  );
}

function ToneChoice({ value, onChange }: { value: Tone; onChange: (tone: Tone) => void }) {
  const { scheme, colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Color" style={styles.tones}>
      {toneNames.map((tone) => (
        <PressableScale
          key={tone}
          accessibilityRole="radio"
          aria-checked={tone === value}
          accessibilityLabel={toneLabels[tone]}
          hitSlop={3}
          onPress={() => onChange(tone)}
          style={[styles.ring, { borderColor: tone === value ? colors.text : 'transparent' }]}>
          <View style={[styles.tone, { backgroundColor: toneColors(tone, scheme).dot }]} />
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  tones: { flexDirection: 'row', justifyContent: 'space-between' },
  ring: { padding: 3, borderWidth: 2, borderRadius: radii.full },
  tone: { width: 28, height: 28, borderRadius: radii.full },
});
