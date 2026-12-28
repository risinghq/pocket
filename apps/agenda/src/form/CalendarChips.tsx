import { ChipRow, toneColors, useTheme } from '@rising/ui';
import { useAgenda } from '../data/AgendaProvider';

export type CalendarChipsProps = {
  /** The id of the chosen calendar. */
  value: string;
  onChange: (id: string) => void;
  /** The padding of the container, so the chips scroll to its edges. */
  bleed: number;
};

/** Which calendar an event belongs to. */
export function CalendarChips({ value, onChange, bleed }: CalendarChipsProps) {
  const { scheme } = useTheme();
  const { agenda } = useAgenda();

  const options = agenda.calendars.map(({ id, name, tone }) => ({
    value: id,
    label: name,
    dot: toneColors(tone, scheme).dot,
  }));

  return (
    <ChipRow label="Calendario" bleed={bleed} options={options} value={value} onChange={onChange} />
  );
}
