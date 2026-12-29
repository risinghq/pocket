import { Chip, haptic, space, toneColors, useTheme } from '@rising/ui';
import { ScrollView, StyleSheet } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { pageMargin } from '../layout';

/** The calendars kept for reference. Each chip lays the events of one over the hours. */
export function ReferenceChips() {
  const { scheme } = useTheme();
  const { agenda, asked, askFor } = useAgenda();

  const calendars = [...agenda.calendars, ...agenda.phone.calendars].filter(
    ({ show }) => show === 'asked'
  );
  if (calendars.length === 0) return null;

  return (
    <ScrollView
      horizontal
      accessibilityLabel="Calendarios de consulta"
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.chips}>
      {calendars.map(({ id, name, tone }) => {
        const selected = asked.has(id);

        return (
          <Chip
            key={id}
            accessibilityRole="checkbox"
            aria-checked={selected}
            size="small"
            label={name}
            dot={toneColors(tone, scheme).dot}
            selected={selected}
            onPress={() => {
              haptic('selection');
              askFor(id, !selected);
            }}
          />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 0 },
  chips: { gap: space.sm, paddingHorizontal: pageMargin },
});
