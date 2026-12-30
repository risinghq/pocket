import { Disc, PressableScale, space, Text, useTheme } from '@rising/ui';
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
      : ({ fill: undefined, ink: 'text' } as const);

  return (
    <PressableScale
      accessibilityLabel={dateLabel(day, today)}
      aria-selected={selected}
      onPress={onPress}
      style={[styles.day, style]}>
      <Text variant="caption" weight="medium" color={selected ? 'text' : 'textMuted'}>
        {capitalize(shortWeekday(day))}
      </Text>
      <Disc size={36} color={look.fill}>
        <Text variant="callout" weight="semibold" color={look.ink} maxFontSizeMultiplier={1.2}>
          {new Date(day).getDate()}
        </Text>
      </Disc>
      <Disc size={5} color={selected && isToday ? colors.accent : undefined} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', paddingHorizontal: pageMargin },
  aligned: { paddingLeft: pageMargin + hoursWidth },
  column: { flex: 1 },
  day: { alignItems: 'center', gap: space.xs },
});
