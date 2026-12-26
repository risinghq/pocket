import { ChipRow, FieldRow, space } from '@rising/ui';
import { useState } from 'react';
import { repeatLabel } from '../calendar/format';
import type { Every, Repeat } from '../calendar/model';
import { Stepper } from './Stepper';

type Choice = Every | 'never';

const choices: { value: Choice; label: string }[] = [
  { value: 'never', label: 'No' },
  { value: 'day', label: 'Por día' },
  { value: 'week', label: 'Por semana' },
  { value: 'month', label: 'Por mes' },
  { value: 'year', label: 'Por año' },
];

const longestInterval = 30;
const fewestTimes = 2;
const mostTimes = 200;

export type RepeatFieldProps = {
  value: Repeat | null;
  onChange: (repeat: Repeat | null) => void;
};

export function RepeatField({ value, onChange }: RepeatFieldProps) {
  const [open, setOpen] = useState(false);

  function choose(every: Choice) {
    onChange(every === 'never' ? null : { interval: 1, count: null, ...value, every });
  }

  return (
    <FieldRow
      icon="repeat"
      title={repeatLabel(value)}
      empty={!value}
      expanded={open}
      onPress={() => setOpen(!open)}>
      <ChipRow
        label="Se repite"
        on="card"
        bleed={space.md}
        options={choices}
        value={value?.every ?? 'never'}
        onChange={choose}
      />
      {value ? <RepeatSteppers value={value} onChange={onChange} /> : null}
    </FieldRow>
  );
}

/** How far apart the repeats are, and how many there are. One step below the fewest is no end. */
function RepeatSteppers({
  value,
  onChange,
}: {
  value: Repeat;
  onChange: (repeat: Repeat) => void;
}) {
  const { interval, count } = value;

  return (
    <>
      <Stepper
        label="Cada cuánto"
        value={repeatLabel({ ...value, count: null })}
        onLess={interval > 1 ? () => onChange({ ...value, interval: interval - 1 }) : undefined}
        onMore={
          interval < longestInterval
            ? () => onChange({ ...value, interval: interval + 1 })
            : undefined
        }
      />
      <Stepper
        label="Cuántas veces"
        value={count ? `${count} veces` : 'Sin fin'}
        onLess={
          count
            ? () => onChange({ ...value, count: count > fewestTimes ? count - 1 : null })
            : undefined
        }
        onMore={
          (count ?? 0) < mostTimes
            ? () => onChange({ ...value, count: count ? count + 1 : fewestTimes })
            : undefined
        }
      />
    </>
  );
}
