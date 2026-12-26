import { ChipRow, FieldRow, space } from '@rising/ui';
import { useState } from 'react';
import { reminderLabel } from '../calendar/format';
import { dayReminders, timedReminders } from './fields';

export type ReminderFieldProps = {
  value: number | null;
  allDay: boolean;
  onChange: (reminder: number | null) => void;
};

export function ReminderField({ value, allDay, onChange }: ReminderFieldProps) {
  const [open, setOpen] = useState(false);

  const options = (allDay ? dayReminders : timedReminders).map((reminder) => ({
    value: String(reminder),
    label: reminderLabel(reminder),
  }));

  return (
    <FieldRow
      icon="notifications-outline"
      title={reminderLabel(value)}
      empty={value === null}
      expanded={open}
      onPress={() => setOpen(!open)}>
      <ChipRow
        label="Aviso"
        on="card"
        bleed={space.lg}
        options={options}
        value={String(value)}
        onChange={(chosen) => onChange(chosen === 'null' ? null : Number(chosen))}
      />
    </FieldRow>
  );
}
