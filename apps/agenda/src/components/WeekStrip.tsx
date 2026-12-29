import { PressableScale, radii, space, Text, useTheme } from '@rising/ui';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Day } from '../calendar/dates';
import { capitalize, dateLabel, shortWeekday } from '../calendar/format';
import { hoursWidth, pageMargin } from '../layout';

export type WeekStripProps = {
  days: readonly Day[];
  today: Day;
  selected: Day | null;
  /** Whether each day stands over its column of the time grid. */
  aligned: boolean;
  onSelect: (day: Day) => void;
};

export function WeekStrip({ days, today, selected, aligned, onSelect }: WeekStripProps) {
  return (
    <View style={[styles.strip, aligned && styles.aligned]}>
      {days.map((day) => (
        <StripDay
          key={day}
          day={day}
          today={today}
          selected={day === selected}
          onPress={() => onSelect(day)}
          style={styles.column}
        />
      ))}
    </View>
  );
}

type StripDayProps = {
  day: Day;
  today: Day;
  selected: boolean;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
};

function StripDay({ day, today, selected, onPress, style }: StripDayProps) {
  const { colors } = useTheme();
  const isToday = day === today;

  const look = isToday
    ? ({ fill: colors.accent, ink: 'onAccent' } as const)
    : selected
      ? ({ fill: colors.text, ink: 'card' } as const)
      : ({ fill: 'transparent', ink: 'text' } as const);

  return (
    <PressableScale
      accessibilityLabel={dateLabel(day, today)}
      aria-selected={selected}
      onPress={onPress}
      style={[styles.day, style]}>
      <Text variant="caption" weight="medium" color={selected ? 'text' : 'textMuted'}>
        {capitalize(shortWeekday(day))}
      </Text>
      {/* A new view for each fill: Android draws a square when a clear one gains a color. */}
      <View key={look.fill} style={[styles.number, { backgroundColor: look.fill }]}>
        <Text variant="callout" weight="semibold" color={look.ink} maxFontSizeMultiplier={1.2}>
          {new Date(day).getDate()}
        </Text>
      </View>
      <View style={[styles.mark, selected && isToday && { backgroundColor: colors.accent }]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', paddingHorizontal: pageMargin },
  aligned: { paddingLeft: pageMargin + hoursWidth },
  column: { flex: 1 },
  day: { alignItems: 'center', gap: space.xs },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: radii.full,
  },
  mark: { width: 5, height: 5, borderRadius: radii.full },
});
