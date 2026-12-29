import { Chip, FieldRow, haptic, space } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { reminderLabel, remindersLabel } from '../calendar/format';
import { dayReminders, timedReminders } from './fields';

export type ReminderFieldProps = {
  value: readonly number[];
  allDay: boolean;
  onChange: (reminders: number[]) => void;
};

/** When the event reminds: as many times as the person marks, or none. */
export function ReminderField({ value, allDay, onChange }: ReminderFieldProps) {
  const [open, setOpen] = useState(false);

  // An event of the phone can remind at a time that is no choice here. Its chip
  // stays after a tap, so the person can take the tap back.
  const [others] = useState(() =>
    value.filter((each) => !dayReminders.includes(each) && !timedReminders.includes(each))
  );
  const choices = [...(allDay ? dayReminders : timedReminders), ...others].sort((a, b) => a - b);

  function toggle(reminder: number) {
    haptic('selection');
    onChange(
      value.includes(reminder) ? value.filter((each) => each !== reminder) : [...value, reminder]
    );
  }

  return (
    <FieldRow
      icon="notifications-outline"
      title={remindersLabel(value)}
      empty={value.length === 0}
      expanded={open}
      onPress={() => setOpen(!open)}>
      <View style={styles.choices}>
        {choices.map((reminder) => (
          <Chip
            key={reminder}
            accessibilityRole="checkbox"
            aria-checked={value.includes(reminder)}
            label={reminderLabel(reminder)}
            on="card"
            selected={value.includes(reminder)}
            onPress={() => toggle(reminder)}
          />
        ))}
      </View>
    </FieldRow>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
