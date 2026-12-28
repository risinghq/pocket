import { haptic, PressableScale, radii, Text, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { weekdayInitial, weekdayNameOf } from '../calendar/format';
import type { Weekday, WeekStart } from '../calendar/model';

export type WeekdayPickerProps = {
  value: readonly Weekday[];
  onChange: (weekdays: Weekday[]) => void;
  weekStart: WeekStart;
};

/** The days of the week an event repeats on. One always stays. */
export function WeekdayPicker({ value, onChange, weekStart }: WeekdayPickerProps) {
  const { colors } = useTheme();

  function toggle(weekday: Weekday) {
    const next = value.includes(weekday)
      ? value.filter((each) => each !== weekday)
      : [...value, weekday];
    if (next.length === 0) return;

    haptic('selection');
    onChange(next);
  }

  return (
    <View style={styles.row}>
      {Array.from({ length: 7 }, (_, index) => (weekStart + index) % 7).map((weekday) => {
        const chosen = value.includes(weekday);

        return (
          <PressableScale
            key={weekday}
            accessibilityRole="checkbox"
            accessibilityLabel={weekdayNameOf(weekday)}
            aria-checked={chosen}
            hitSlop={4}
            onPress={() => toggle(weekday)}
            style={[styles.day, { backgroundColor: chosen ? colors.accent : colors.surface }]}>
            <Text
              variant="subheadline"
              weight="medium"
              maxFontSizeMultiplier={1.2}
              color={chosen ? 'onAccent' : 'text'}>
              {weekdayInitial(weekday)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
});
