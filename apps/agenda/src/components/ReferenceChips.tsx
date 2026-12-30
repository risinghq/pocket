import { Chip, haptic, space, toneColors, useTheme } from '@rising/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { pageMargin } from '../layout';

/**
 * The calendars kept for reference. Each chip lays the events of one over the
 * hours. `leading` stays in place while they scroll past it.
 */
export function ReferenceChips({ leading }: { leading?: ReactNode }) {
  const { scheme } = useTheme();
  const { agenda, asked, askFor } = useAgenda();

  const calendars = [...agenda.calendars, ...agenda.phone.calendars].filter(
    ({ show }) => show === 'asked'
  );
  if (calendars.length === 0 && !leading) return null;

  return (
    // A scroller grows into the room around it. The view keeps it as tall as its chips.
    <View style={styles.row}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <ScrollView
        horizontal
        accessibilityLabel="Calendarios de consulta"
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        contentContainerStyle={[styles.chips, leading ? styles.afterLeading : null]}>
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
  row: { flexDirection: 'row' },
  leading: { paddingLeft: pageMargin },
  scroller: { flex: 1 },
  chips: { gap: space.sm, paddingHorizontal: pageMargin },
  afterLeading: { paddingLeft: space.sm },
});
