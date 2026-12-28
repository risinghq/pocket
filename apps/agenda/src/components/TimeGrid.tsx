import { space, Text, useTheme } from '@rising/ui';
import { useState, type ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { dayOf, minuteOfDay, type Day } from '../calendar/dates';
import { hourLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { hourHeight, hoursWidth } from '../layout';
import { DayColumn } from './DayColumn';

export type TimeGridProps = {
  days: readonly Day[];
  /** The occurrences of each day that have an hour. */
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  now: number;
  /** How the columns come in when the days change. The hours stay in place. */
  entering: ComponentProps<typeof Animated.View>['entering'];
  /** Room under the last hour for the bar that floats over it. */
  bottomPadding: number;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
};

const usualFirstHour = 7;

/** An hour before now when today is shown, so the next events are in sight. */
function openingHour(days: readonly Day[], now: number): number {
  if (!days.includes(dayOf(now))) return usualFirstHour;

  return Math.max(0, Math.floor(minuteOfDay(now) / 60) - 1);
}

export function TimeGrid({
  days,
  byDay,
  now,
  entering,
  bottomPadding,
  onOpen,
  onAddAt,
}: TimeGridProps) {
  const { colors } = useTheme();
  const [first] = days;

  // Kept from the first render: a new offset would scroll the grid under the reader.
  const [opening] = useState(() => ({ x: 0, y: openingHour(days, now) * hourHeight }));

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentOffset={opening}
      contentContainerStyle={{ paddingTop: space.md, paddingBottom: bottomPadding }}>
      <View style={styles.grid}>
        <HourLines />
        <Animated.View key={`${first} ${days.length}`} entering={entering} style={styles.days}>
          {days.map((day, index) => (
            <View
              key={day}
              style={[styles.day, index > 0 && { borderLeftWidth: 1, borderColor: colors.border }]}>
              <DayColumn
                day={day}
                occurrences={byDay.get(day) ?? []}
                now={now}
                narrow={days.length > 1}
                onOpen={onOpen}
                onAddAt={onAddAt}
              />
            </View>
          ))}
        </Animated.View>
      </View>
    </ScrollView>
  );
}

function HourLines() {
  const { colors } = useTheme();

  return Array.from({ length: 24 }, (_, index) => (
    <View key={index} style={[styles.hour, { top: index * hourHeight }]}>
      <Text variant="caption2" weight="medium" color="textMuted" style={styles.hourLabel}>
        {index === 0 ? '' : hourLabel(index)}
      </Text>
      <View style={[styles.hourLine, { backgroundColor: colors.border }]} />
    </View>
  ));
}

const styles = StyleSheet.create({
  grid: { height: 24 * hourHeight },
  hour: { position: 'absolute', left: 0, right: 0, flexDirection: 'row' },
  // Half its line height up, so each label is level with its line.
  hourLabel: { width: hoursWidth, marginTop: -6, textAlign: 'center' },
  hourLine: { flex: 1, height: 1 },
  days: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: hoursWidth,
    right: 0,
    flexDirection: 'row',
  },
  day: { flex: 1 },
});
