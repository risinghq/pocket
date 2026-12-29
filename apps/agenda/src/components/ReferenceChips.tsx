import { Chip, haptic, space, toneColors, useTheme } from '@rising/ui';
import { ScrollView, StyleSheet, View } from 'react-native';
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
    // A scroller grows into the room around it. The view keeps it as tall as its chips.
    <View>
      <ScrollView
        horizontal
        accessibilityLabel="Calendarios de consulta"
        showsHorizontalScrollIndicator={false}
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
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { gap: space.sm, paddingHorizontal: pageMargin },
});
