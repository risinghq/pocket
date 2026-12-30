import { PressableScale, space, Text, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { hour, type Day } from '../calendar/dates';
import { spokenLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { areNarrow, hoursWidth } from '../layout';
import { EventBlock } from './EventBlock';

/** Whether an occurrence belongs above the hours: it fills a day, or it lasts one or more. */
export function isAllDay({ event, start, end }: Occurrence): boolean {
  return event.allDay || end - start >= 24 * hour;
}

export type AllDayRowProps = {
  days: readonly Day[];
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  onOpen: (occurrence: Occurrence) => void;
};

/** What lasts all day, over the time grid. Without any, the row takes no room. */
export function AllDayRow({ days, byDay, onOpen }: AllDayRowProps) {
  const { colors } = useTheme();
  if (days.every((day) => !byDay.get(day)?.length)) return null;

  return (
    <View style={[styles.row, { borderColor: colors.border }]}>
      <Text variant="caption2" weight="medium" color="textMuted" style={styles.label}>
        Todo{'\n'}el día
      </Text>
      {days.map((day) => (
        <View key={day} style={styles.day}>
          {byDay.get(day)?.map((occurrence) => (
            <PressableScale
              key={occurrence.key}
              accessibilityLabel={spokenLabel(occurrence)}
              onPress={() => onOpen(occurrence)}
              style={styles.event}>
              <EventBlock
                occurrence={occurrence}
                narrow={areNarrow(days.length)}
                style={styles.block}
              />
            </PressableScale>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: space.sm,
    borderBottomWidth: 1,
  },
  label: { width: hoursWidth, textAlign: 'center' },
  day: { flex: 1, gap: 2 },
  event: { height: 26, paddingRight: 2 },
  block: { flex: 1 },
});
