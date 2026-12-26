import Ionicons from '@expo/vector-icons/Ionicons';
import {
  FieldGroup,
  PressableScale,
  radii,
  space,
  Text,
  Toggle,
  toneColors,
  useTheme,
} from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Calendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';

export type CalendarListProps = { onEdit: (calendar: Calendar) => void; onAdd: () => void };

/** Every calendar, with a switch that shows or hides its events. */
export function CalendarList({ onEdit, onAdd }: CalendarListProps) {
  const { scheme, colors } = useTheme();
  const { agenda, hideCalendar } = useAgenda();

  return (
    <FieldGroup>
      {agenda.calendars.map((calendar) => (
        <View key={calendar.id} style={styles.row}>
          <PressableScale
            accessibilityLabel={`Editar ${calendar.name}`}
            onPress={() => onEdit(calendar)}
            scaleTo={0.98}
            style={styles.name}>
            <View
              style={[styles.dot, { backgroundColor: toneColors(calendar.tone, scheme).dot }]}
            />
            <Text variant="callout" weight="medium" color={calendar.hidden ? 'textMuted' : 'text'}>
              {calendar.name}
            </Text>
          </PressableScale>
          <Toggle
            label={`Mostrar ${calendar.name}`}
            value={!calendar.hidden}
            onChange={(shown) => void hideCalendar(calendar.id, !shown)}
          />
        </View>
      ))}
      <PressableScale
        accessibilityLabel="Nuevo calendario"
        onPress={onAdd}
        scaleTo={0.98}
        style={styles.row}>
        <Ionicons name="add" size={20} color={colors.accent} style={styles.add} />
        <Text variant="callout" weight="medium" color="accent">
          Nuevo calendario
        </Text>
      </PressableScale>
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  // Centers the icon on the dots above it.
  add: { marginLeft: -3, marginRight: space.md - 3 },
});
