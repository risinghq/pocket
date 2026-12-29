import { ChipRow, toneColors, useTheme } from '@rising/ui';
import type { Calendar } from '../calendar/model';

export type CalendarChipsProps = {
  /** The calendars to choose from. */
  calendars: readonly Pick<Calendar, 'id' | 'name' | 'tone'>[];
  /** The id of the chosen calendar. */
  value: string;
  onChange: (id: string) => void;
  /** The padding of the container, so the chips scroll to its edges. */
  bleed: number;
};

/** Which calendar an event belongs to. */
export function CalendarChips({ calendars, value, onChange, bleed }: CalendarChipsProps) {
  const { scheme } = useTheme();

  const options = calendars.map(({ id, name, tone }) => ({
    value: id,
    label: name,
    dot: toneColors(tone, scheme).dot,
  }));

  return (
    <ChipRow label="Calendario" bleed={bleed} options={options} value={value} onChange={onChange} />
  );
}
