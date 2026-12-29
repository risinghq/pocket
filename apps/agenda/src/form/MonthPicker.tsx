import { radii, RoundButton, Text, useTheme } from '@rising/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { addMonths, monthOf, weeksOf, type Day } from '../calendar/dates';
import { capitalize, dateLabel, monthName, weekdayHeaders } from '../calendar/format';
import type { WeekStart } from '../calendar/model';

export type MonthPickerProps = {
  value: Day;
  onChange: (day: Day) => void;
  today: Day;
  weekStart: WeekStart;
};

/** A small month to choose a day from. */
export function MonthPicker({ value, onChange, today, weekStart }: MonthPickerProps) {
  const [month, setMonth] = useState(() => monthOf(value));

  return (
    <View>
      <View style={styles.header}>
        <RoundButton
          icon="chevron-back"
          label="Mes anterior"
          fill="none"
          size={36}
          onPress={() => setMonth(addMonths(month, -1))}
        />
        <Text variant="subheadline" weight="semibold">
          {capitalize(monthName(month))} {new Date(month).getFullYear()}
        </Text>
        <RoundButton
          icon="chevron-forward"
          label="Mes siguiente"
          fill="none"
          size={36}
          onPress={() => setMonth(addMonths(month, 1))}
        />
      </View>

      <View style={styles.week}>
        {weekdayHeaders(weekStart).map((name) => (
          <Text key={name} variant="caption2" weight="medium" color="textMuted" style={styles.name}>
            {name}
          </Text>
        ))}
      </View>

      {weeksOf(month, weekStart).map((days) => (
        <View key={days[0]} style={styles.week}>
          {days.map((day) => (
            <PickerDay
              key={day}
              day={day}
              today={today}
              selected={day === value}
              outside={monthOf(day) !== month}
              onPress={() => onChange(day)}
              style={styles.column}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

type PickerDayProps = {
  day: Day;
  today: Day;
  selected: boolean;
  outside: boolean;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
};

function PickerDay({ day, today, selected, outside, onPress, style }: PickerDayProps) {
  const { colors } = useTheme();
  const rest = day === today ? 'accent' : outside ? 'textFaint' : 'text';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dateLabel(day, today)}
      aria-selected={selected}
      onPress={onPress}
      style={[styles.day, style]}>
      <View style={[styles.number, selected && { backgroundColor: colors.accent }]}>
        <Text
          variant="subheadline"
          weight={selected || day === today ? 'semibold' : 'medium'}
          color={selected ? 'onAccent' : rest}
          maxFontSizeMultiplier={1.2}>
          {new Date(day).getDate()}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  name: { flex: 1, textAlign: 'center' },
  column: { flex: 1 },
  day: { alignItems: 'center', justifyContent: 'center', height: 44 },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: radii.full,
  },
});
