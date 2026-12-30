import { durations, radii, shadows, Text, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import Animated, { type CSSTransitionProperties } from 'react-native-reanimated';
import { addDays, minute, type Day } from '../calendar/dates';
import type { Grip } from '../calendar/drag';
import { clockLabel } from '../calendar/format';
import { areNarrow, hoursWidth } from '../layout';
import { blockFrame } from './blockFrame';
import { EventBlock } from './EventBlock';
import { hourHeight, type HourScale } from './hourScale';
import type { Lifted } from './useEventDrag';

export type LiftedEventProps = {
  lifted: Lifted;
  days: readonly Day[];
  scale: HourScale;
  /** Tells what part of the event a touch began on. */
  onGrab: (grip: Grip) => void;
};

/** The event a person is moving, over the columns, with its times beside the hours. */
export function LiftedEvent({ lifted, days, scale, onGrab }: LiftedEventProps) {
  const { colors } = useTheme();
  const { occurrence, span } = lifted;
  const { start, end } = span;

  const pieces = days.flatMap((day, index) =>
    start < addDays(day, 1) && end > day ? [{ day, index, ...blockFrame(scale, day, span) }] : []
  );
  const width = 100 / days.length;

  // The two times of a short event would cover each other.
  const showsEnd = end - start >= 30 * minute;

  // Only an event has a length. A task is a moment.
  const resizable = occurrence.event.kind === 'event';

  return (
    <>
      {pieces.map(({ day, index, top, height }, order) => {
        const starts = start >= day;
        const ends = end <= addDays(day, 1);

        return (
          <Animated.View
            // The first piece stays the same view as it crosses to another day.
            // oxlint-disable-next-line no-array-index-key
            key={order}
            pointerEvents="box-none"
            style={[
              styles.piece,
              glide,
              { top, height, left: `${index * width}%`, width: `${width}%` },
            ]}>
            <View
              testID="lifted-event"
              onStartShouldSetResponder={() => grab(onGrab, 'whole')}
              style={[
                styles.block,
                { backgroundColor: colors.card, borderColor: colors.accent },
                areNarrow(days.length) && styles.narrow,
              ]}>
              <EventBlock
                occurrence={occurrence}
                narrow={areNarrow(days.length)}
                titleLines={height < hourHeight ? 1 : 2}
                style={styles.fill}
              />
            </View>
            {resizable && starts ? <Handle grip="start" onGrab={onGrab} /> : null}
            {resizable && ends ? <Handle grip="end" onGrab={onGrab} /> : null}
          </Animated.View>
        );
      })}
      {pieces.map(({ day, top, height }) => (
        <View key={day} pointerEvents="none" style={StyleSheet.absoluteFill}>
          {start >= day ? <TimeMark top={top} at={start} /> : null}
          {end <= addDays(day, 1) && showsEnd ? <TimeMark top={top + height} at={end} /> : null}
        </View>
      ))}
    </>
  );
}

/** Names the part and leaves the touch to the grid, which drags whatever part was named. */
function grab(onGrab: (grip: Grip) => void, grip: Grip): boolean {
  onGrab(grip);
  return false;
}

function Handle({ grip, onGrab }: { grip: 'start' | 'end'; onGrab: (grip: Grip) => void }) {
  const { colors } = useTheme();

  return (
    <View
      onStartShouldSetResponder={() => grab(onGrab, grip)}
      style={[styles.handle, grip === 'start' ? styles.startHandle : styles.endHandle]}>
      <View style={[styles.dot, { backgroundColor: colors.card, borderColor: colors.accent }]} />
    </View>
  );
}

function TimeMark({ top, at }: { top: number; at: number }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.mark, { top: top - markHeight / 2, backgroundColor: colors.card }]}>
      <Text variant="caption" weight="semibold" color="accent" maxFontSizeMultiplier={1.2}>
        {clockLabel(at)}
      </Text>
    </View>
  );
}

const glide: CSSTransitionProperties = {
  transitionProperty: ['top', 'left', 'height'],
  transitionDuration: durations.fast,
};

const markHeight = 18;
const handleSize = 36;

const styles = StyleSheet.create({
  piece: { position: 'absolute' },
  block: { flex: 1, borderWidth: 1.5, borderRadius: radii.md, boxShadow: shadows.medium },
  narrow: { borderRadius: radii.xs },
  fill: { flex: 1 },
  handle: {
    position: 'absolute',
    width: handleSize,
    height: handleSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // On the corners away from the title.
  startHandle: { top: -handleSize / 2, right: -handleSize / 4 },
  endHandle: { bottom: -handleSize / 2, left: -handleSize / 4 },
  dot: { width: 12, height: 12, borderWidth: 2, borderRadius: radii.full },
  mark: {
    position: 'absolute',
    left: -hoursWidth,
    width: hoursWidth,
    height: markHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
