import { space, Wheel } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

const hours = Array.from({ length: 12 }, (_, index) => {
  const label = String(index + 1);
  return { value: label, label };
});

const halves = [
  { value: 'am', label: 'a. m.' },
  { value: 'pm', label: 'p. m.' },
] as const;

const step = 5;

/** Every five minutes, and the current one when it falls between two. */
function minuteOptions(current: number) {
  const values = Array.from({ length: 60 / step }, (_, index) => index * step);
  if (!values.includes(current)) values.push(current);

  return values
    .sort((a, b) => a - b)
    .map((value) => ({ value: String(value), label: String(value).padStart(2, '0') }));
}

export type TimePickerProps = {
  /** Minutes since midnight. */
  value: number;
  onChange: (minutes: number) => void;
};

export function TimePicker({ value, onChange }: TimePickerProps) {
  const hourOfDay = Math.floor(value / 60);
  const minute = value % 60;
  const half = hourOfDay < 12 ? 'am' : 'pm';

  function change(hour12: number, nextMinute: number, nextHalf: 'am' | 'pm') {
    const hour24 = (hour12 % 12) + (nextHalf === 'pm' ? 12 : 0);
    onChange(hour24 * 60 + nextMinute);
  }

  const hour12 = hourOfDay % 12 || 12;

  return (
    <View style={styles.wheels}>
      <Wheel
        label="Hora"
        options={hours}
        value={String(hour12)}
        onChange={(next) => change(Number(next), minute, half)}
        style={styles.wheel}
      />
      <Wheel
        label="Minutos"
        options={minuteOptions(minute)}
        value={String(minute)}
        onChange={(next) => change(hour12, Number(next), half)}
        style={styles.wheel}
      />
      <Wheel
        label="a. m. o p. m."
        options={halves}
        value={half}
        onChange={(next) => change(hour12, minute, next)}
        style={styles.wheel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wheels: { flexDirection: 'row', gap: space.sm },
  wheel: { flex: 1 },
});
