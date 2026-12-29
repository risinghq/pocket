import { PressableScale, radii, useMinute, useTheme } from '@rising/ui';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { placeInColumns, type Placed } from '../calendar/columns';
import { atMinute, minuteOfDay, type Day } from '../calendar/dates';
import { dateLabel, spokenLabel, timeLabel, whenLabel } from '../calendar/format';
import { isEditable } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { hourHeight } from '../layout';
import { blockFrame } from './blockFrame';
import { EventBlock } from './EventBlock';

export type DayColumnProps = {
  day: Day;
  occurrences: readonly Occurrence[];
  today: Day;
  /** Whether the column is one of a week, too thin for a time under each title. */
  narrow: boolean;
  /** The occurrence that is off the grid, which leaves a faint copy in its place. */
  liftedKey: string | null;
  onOpen: (occurrence: Occurrence) => void;
  /** Holding an event that agenda may change. */
  onHold: (occurrence: Occurrence) => void;
  /** The end of a touch on an event. */
  onLetGo: () => void;
  onAddAt: (start: number) => void;
};

const minutesInDay = 24 * 60;
const minutesForDetail = 45;
const holdMs = 350;
/** The height of a title line in a week's column. */
const narrowLine = 14;

/** The events of one day, each at its hour. A tap on free time adds one there. */
export function DayColumn({
  day,
  occurrences,
  today,
  narrow,
  liftedKey,
  onOpen,
  onHold,
  onLetGo,
  onAddAt,
}: DayColumnProps) {
  const placed = useMemo(() => placeInColumns(occurrences), [occurrences]);

  function addAt(y: number) {
    const halfHour = Math.floor((y / hourHeight) * 2) * 30;
    onAddAt(atMinute(day, Math.min(Math.max(halfHour, 0), minutesInDay - 30)));
  }

  return (
    <View style={styles.column}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Agregar evento el ${dateLabel(day, today)}`}
        onPress={({ nativeEvent }) => addAt(nativeEvent.locationY)}
        style={StyleSheet.absoluteFill}
      />
      {placed.map((item) => (
        <TimedEvent
          key={item.occurrence.key}
          placed={item}
          day={day}
          narrow={narrow}
          lifted={item.occurrence.key === liftedKey}
          onPress={() => onOpen(item.occurrence)}
          onHold={isEditable(item.occurrence.event) ? () => onHold(item.occurrence) : undefined}
          onLetGo={onLetGo}
        />
      ))}
      {day === today ? <NowLine /> : null}
    </View>
  );
}

type TimedEventProps = {
  placed: Placed;
  day: Day;
  narrow: boolean;
  lifted: boolean;
  onPress: () => void;
  onHold?: () => void;
  onLetGo: () => void;
};

function TimedEvent({ placed, day, narrow, lifted, onPress, onHold, onLetGo }: TimedEventProps) {
  const { colors } = useTheme();
  const { occurrence, column, columns } = placed;
  const { top, height, minutes } = blockFrame(day, occurrence);

  // Beside another event the full range does not fit, and the height shows the end.
  const when = columns > 1 ? timeLabel(occurrence.start) : whenLabel(occurrence);

  return (
    <PressableScale
      accessibilityLabel={spokenLabel(occurrence)}
      onPress={onPress}
      onLongPress={onHold}
      delayLongPress={holdMs}
      onPressOut={onLetGo}
      scaleTo={0.98}
      style={[
        styles.event,
        {
          top,
          height,
          left: `${(column / columns) * 100}%`,
          width: `${100 / columns}%`,
          borderColor: colors.card,
          opacity: lifted ? 0.4 : 1,
        },
      ]}>
      <EventBlock
        occurrence={occurrence}
        narrow={narrow}
        split={narrow && columns > 1}
        titleLines={narrow ? Math.max(1, Math.floor((height - 8) / narrowLine)) : 1}
        detail={!narrow && minutes >= minutesForDetail ? when : undefined}
      />
    </PressableScale>
  );
}

function NowLine() {
  const { colors } = useTheme();
  const { now: clock } = useAgenda();
  const now = useMinute(clock);

  return (
    <View
      pointerEvents="none"
      testID="now-line"
      style={[
        styles.now,
        { top: (minuteOfDay(now) / 60) * hourHeight - 1, backgroundColor: colors.accent },
      ]}>
      <View style={[styles.nowDot, { backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  column: { height: 24 * hourHeight },
  // The border is the gap between neighbors, in the color of the card.
  event: { position: 'absolute', borderWidth: 1 },
  now: { position: 'absolute', left: 0, right: 0, height: 2 },
  nowDot: {
    position: 'absolute',
    left: -4,
    top: -4,
    width: 10,
    height: 10,
    borderRadius: radii.full,
  },
});
