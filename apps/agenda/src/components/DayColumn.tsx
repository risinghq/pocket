import { PressableScale, radii, space, useMinute, useTheme } from '@rising/ui';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { placeInColumns, type Placed } from '../calendar/columns';
import { atMinute, minuteOfDay, type Day } from '../calendar/dates';
import { dateLabel, spokenLabel, timeLabel, whenLabel } from '../calendar/format';
import { isEditable } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { areNarrow, areThin } from '../layout';
import { blockFrame } from './blockFrame';
import { EventBlock } from './EventBlock';
import { EventStrip } from './EventStrip';
import type { HourScale } from './hourScale';

export type DayColumnProps = {
  day: Day;
  occurrences: readonly Occurrence[];
  scale: HourScale;
  /** How far the grid is scrolled. */
  scroll: SharedValue<number>;
  today: Day;
  /** How many days share the grid. */
  days: number;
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
const heightForDetail = 45;
/** From here on, a block can fill much of the screen with its name scrolled away. */
const heightForSticky = 90;
const holdMs = 350;
/** The height of a title line in a narrow block. */
const narrowLine = 14;

const widestStrip = 8;
/** What all the strips of a day may take from the event that has a name. */
const roomForStrips = 14;
/** Only the outermost strip gains on the right, so most of the room is on the left. */
const stripHitSlop = { left: 10, right: 4 };

/** The events of one day, each at its hour. A tap on free time adds one there. */
export function DayColumn({
  day,
  occurrences,
  scale,
  scroll,
  today,
  days,
  liftedKey,
  onOpen,
  onHold,
  onLetGo,
  onAddAt,
}: DayColumnProps) {
  const placed = useMemo(() => placeInColumns(occurrences), [occurrences]);

  function addAt(y: number) {
    const halfHour = Math.floor(scale.minuteAt(y) / 30) * 30;
    onAddAt(atMinute(day, Math.min(halfHour, minutesInDay - 30)));
  }

  return (
    <View style={{ height: scale.height }}>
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
          scale={scale}
          scroll={scroll}
          days={days}
          lifted={item.occurrence.key === liftedKey}
          onPress={() => onOpen(item.occurrence)}
          onHold={isEditable(item.occurrence.event) ? () => onHold(item.occurrence) : undefined}
          onLetGo={onLetGo}
        />
      ))}
      {day === today ? <NowLine scale={scale} /> : null}
    </View>
  );
}

type TimedEventProps = Pick<DayColumnProps, 'day' | 'scale' | 'scroll' | 'days'> & {
  placed: Placed;
  lifted: boolean;
  onPress: () => void;
  onHold?: () => void;
  onLetGo: () => void;
};

function TimedEvent({
  placed,
  day,
  scale,
  scroll,
  days,
  lifted,
  onPress,
  onHold,
  onLetGo,
}: TimedEventProps) {
  const { colors } = useTheme();
  const { occurrence, column, columns } = placed;
  const inStrips = areNarrow(days);
  const isStrip = inStrips && column > 0;
  const narrow = areNarrow(days * columns);
  const { top, height } = blockFrame(scale, day, occurrence);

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
      hitSlop={isStrip ? stripHitSlop : undefined}
      style={[
        styles.event,
        inStrips ? besideStrips(placed) : inEqualParts(placed),
        { top, height, borderColor: colors.card, opacity: lifted ? 0.4 : 1 },
      ]}>
      {isStrip ? (
        <EventStrip occurrence={occurrence} style={styles.block} />
      ) : (
        <EventBlock
          occurrence={occurrence}
          style={styles.block}
          narrow={narrow}
          thin={columns > 1 && areThin(days * columns)}
          titleLines={narrow ? Math.max(1, Math.floor((height - 8) / narrowLine)) : 1}
          detail={!narrow && height >= heightForDetail ? when : undefined}
          sticky={
            height > heightForSticky
              ? // The hours start this far down the content, and the block keeps room around its text.
                { scroll, top: space.md + top, height: height - 8 }
              : undefined
          }
        />
      )}
    </PressableScale>
  );
}

function inEqualParts({ column, columns }: Placed): ViewStyle {
  return { left: `${(column / columns) * 100}%`, width: `${100 / columns}%` };
}

/** A name needs most of a week's column, so the first event takes it and the rest are strips. */
function besideStrips({ column, columns }: Placed): ViewStyle {
  const strips = columns - 1;
  const width = Math.min(widestStrip, roomForStrips / strips);

  return column === 0
    ? { left: 0, right: strips * width }
    : { right: (strips - column) * width, width };
}

function NowLine({ scale }: Pick<DayColumnProps, 'scale'>) {
  const { colors } = useTheme();
  const { now: clock } = useAgenda();
  const now = useMinute(clock);

  return (
    <View
      pointerEvents="none"
      testID="now-line"
      style={[
        styles.now,
        { top: scale.yAt(minuteOfDay(now)) - 1, backgroundColor: colors.accent },
      ]}>
      <View style={[styles.nowDot, { backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The border is the gap between neighbors, in the color of the card.
  event: { position: 'absolute', borderWidth: 1 },
  block: { flex: 1 },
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
