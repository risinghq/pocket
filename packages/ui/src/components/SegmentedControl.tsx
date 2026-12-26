import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { haptic } from '../theme/haptics';
import { radii, space } from '../theme/layout';
import { springs } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type Segment<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What a screen reader announces for the whole row. */
  label?: string;
  /** `floating` is a tall dark capsule that hovers over a screen's content as its navigation. */
  variant?: 'inline' | 'floating';
};

/** A row of choices with a pill that slides to the selected one. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  label,
  variant = 'inline',
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const count = Math.max(1, segments.length);
  const index = Math.max(
    0,
    segments.findIndex((segment) => segment.value === value)
  );
  // The pill animates the selected index and is placed in percentages of the
  // track, so it needs no layout measurement and starts under its segment.
  const position = useSharedValue(index);

  useEffect(() => {
    position.value = withSpring(index, springs.smooth);
  }, [position, index]);

  const pillStyle = useAnimatedStyle(
    () => ({ left: `${(position.value * 100) / count}%` }),
    [position, count]
  );

  const shape = shapes[variant];
  const paint = {
    inline: { track: colors.surface, pill: colors.raised, on: colors.text, off: colors.textMuted },
    floating: {
      track: colors.inverse,
      pill: colors.onInverse,
      on: colors.inverse,
      off: colors.onInverse,
    },
  }[variant];

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.track, shape.track, { backgroundColor: paint.track }]}>
      <View pointerEvents="none" style={[styles.pillArea, shape.pillArea]}>
        <Animated.View
          testID="segmented-pill"
          style={[
            styles.pill,
            shape.pill,
            { width: `${100 / count}%`, backgroundColor: paint.pill },
            pillStyle,
          ]}
        />
      </View>
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            aria-selected={selected}
            onPress={() => {
              if (selected) return;
              haptic('selection');
              onChange(segment.value);
            }}
            style={[styles.segment, shape.segment]}>
            <Text
              variant="subheadline"
              weight={selected ? 'semibold' : 'medium'}
              style={{ color: selected ? paint.on : paint.off }}>
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const INLINE_PAD = 3;
const FLOATING_PAD = 5;

const styles = StyleSheet.create({
  // The pill is 1/count of the track, so segments need equal widths, which
  // flex: 1 gives only when the track has a width of its own to share.
  track: { flexDirection: 'row', alignSelf: 'stretch' },
  pillArea: { position: 'absolute' },
  pill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
});

const shapes = {
  inline: StyleSheet.create({
    track: { padding: INLINE_PAD, borderRadius: radii.md },
    pillArea: { top: INLINE_PAD, bottom: INLINE_PAD, left: INLINE_PAD, right: INLINE_PAD },
    pill: { borderRadius: radii.md - INLINE_PAD },
    segment: { minHeight: 32 },
  }),
  floating: StyleSheet.create({
    track: { padding: FLOATING_PAD, borderRadius: radii.full },
    pillArea: {
      top: FLOATING_PAD,
      bottom: FLOATING_PAD,
      left: FLOATING_PAD,
      right: FLOATING_PAD,
    },
    pill: { borderRadius: radii.full },
    segment: { minHeight: 46 },
  }),
};
