import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { haptic } from '../theme/haptics';
import { radii, space } from '../theme/layout';
import { fillTransition } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import type { IconName } from './iconName';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Text } from './Text';

/** `accent` washes a selected chip in the accent; `solid` fills it with the text color. */
export type ChipTone = 'accent' | 'solid';

/** The surface a chip rests on, which decides its own fill. */
export type ChipGround = 'page' | 'card';

export type ChipProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  selected?: boolean;
  tone?: ChipTone;
  on?: ChipGround;
  /** `small` is for a choice that should stay behind the content. */
  size?: 'regular' | 'small';
  /** The color of a dot before the label. */
  dot?: string;
  trailingIcon?: IconName;
};

export function Chip({
  label,
  selected = false,
  tone = 'accent',
  on = 'page',
  size = 'regular',
  dot,
  trailingIcon,
  style,
  ...props
}: ChipProps) {
  const { colors } = useTheme();
  const small = size === 'small';

  const rest = { fill: on === 'page' ? colors.card : colors.surface, ink: colors.text };
  const chosen = {
    accent: { fill: colors.accentMuted, ink: colors.onAccentMuted },
    solid: { fill: colors.text, ink: colors.card },
  }[tone];
  const { fill, ink } = selected ? chosen : rest;

  return (
    <PressableScale
      accessibilityLabel={label}
      hitSlop={small ? { top: 6, bottom: 6 } : undefined}
      {...props}
      style={[
        styles.chip,
        small && styles.small,
        fillTransition,
        { backgroundColor: fill },
        style,
      ]}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <Text variant={small ? 'footnote' : 'subheadline'} weight="medium" style={{ color: ink }}>
        {label}
      </Text>
      {trailingIcon ? <Ionicons name={trailingIcon} size={16} color={ink} /> : null}
    </PressableScale>
  );
}

export type ChipOption<T extends string> = {
  value: T;
  label: string;
  /** What a screen reader says instead of a label that is short for the eye. */
  spoken?: string;
  dot?: string;
};

export type ChipRowProps<T extends string> = {
  options: readonly ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** What a screen reader announces for the whole row. */
  label: string;
  tone?: ChipTone;
  on?: ChipGround;
  /** The padding of the container the row bleeds through, so chips scroll to its edges. */
  bleed?: number;
  /** A control that stays in place while the options scroll past it. */
  leading?: ReactNode;
};

/** How far the row scrolls to keep `chosen` in view, given where each chip starts. */
function restFor<T extends string>(chosen: T | null, offsets: ReadonlyMap<T, number>) {
  const x = chosen === null ? undefined : offsets.get(chosen);
  if (x === undefined) return null;

  // The row stops where a chip starts, so that none is cut beside `leading`.
  const starts = [...offsets.values()].filter((start) => start >= x - PEEK);
  return Math.min(...starts) - Math.min(...offsets.values());
}

/** One choice from a row of chips that scrolls sideways and keeps the choice in view. */
export function ChipRow<T extends string>({
  options,
  value,
  onChange,
  label,
  tone,
  on,
  bleed = 0,
  leading,
}: ChipRowProps<T>) {
  const scroller = useRef<ScrollViewInstance>(null);
  const chips = useRef(new Map<T, ViewInstance>());
  const offsets = useRef(new Map<T, number>());
  // A later choice scrolls the row instead.
  const [firstValue] = useState(value);
  const [firstRest, setFirstRest] = useState(0);

  const reveal = useCallback((chosen: T | null, animated: boolean) => {
    const x = restFor(chosen, offsets.current);
    if (x !== null) scroller.current?.scrollTo({ x, animated });
  }, []);

  // `onLayout` comes after the row is on screen, where a scroll shows as a jump.
  // Measured here, the row is drawn for the first time where it rests.
  useLayoutEffect(() => {
    for (const [option, chip] of chips.current) offsets.current.set(option, chip.offsetLeft);
    setFirstRest(restFor(firstValue, offsets.current) ?? 0);
  }, [firstValue]);

  // Android would replay a scroll asked for at the start from the row's first chip.
  const revealed = useRef(value);
  useEffect(() => {
    if (revealed.current === value) return;

    revealed.current = value;
    reveal(value, true);
  }, [reveal, value]);

  return (
    // oxlint-disable-next-line pocket/own-box -- The parent asks for this margin with `bleed`.
    <View style={[styles.row, { marginHorizontal: -bleed }]}>
      {leading ? <View style={{ paddingLeft: bleed }}>{leading}</View> : null}
      <ScrollView
        ref={scroller}
        horizontal
        contentOffset={{ x: firstRest, y: 0 }}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.options}
        contentContainerStyle={[
          styles.row,
          { paddingLeft: leading ? 0 : bleed, paddingRight: bleed },
        ]}>
        {options.map((option) => {
          const selected = option.value === value;

          return (
            <View
              key={option.value}
              ref={(chip) => {
                if (chip) chips.current.set(option.value, chip);
                return () => void chips.current.delete(option.value);
              }}
              onLayout={(event) => {
                offsets.current.set(option.value, event.nativeEvent.layout.x);
                if (selected) reveal(option.value, false);
              }}>
              <Chip
                accessibilityRole="radio"
                accessibilityLabel={option.spoken ?? option.label}
                aria-checked={selected}
                label={option.label}
                dot={option.dot}
                tone={tone}
                on={on}
                selected={selected}
                onPress={() => {
                  if (selected) return;
                  haptic('selection');
                  onChange(option.value);
                }}
              />
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

// The most of the row that stays visible before the selected chip: two short ones.
const PEEK = 144;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radii.full,
  },
  small: { gap: 6, minHeight: 32, paddingHorizontal: space.md },
  dot: { width: 9, height: 9, borderRadius: radii.full },
  row: { flexDirection: 'row', gap: space.sm },
  options: { flex: 1 },
});
