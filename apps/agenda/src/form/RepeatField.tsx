import { ChipRow, FieldRow, space, Text } from '@rising/ui';
import { useState } from 'react';
import type { Day } from '../calendar/dates';
import { paceLabel, repeatLabel } from '../calendar/format';
import type { Every, Repeat, Weekday, WeekStart } from '../calendar/model';
import { dayAt, repeating, weekdaysOf } from '../calendar/repeat';
import { MonthPicker } from './MonthPicker';
import { Stepper } from './Stepper';
import { WeekdayPicker } from './WeekdayPicker';

type Choice = Every | 'never';

const choices: { value: Choice; label: string }[] = [
  { value: 'never', label: 'No' },
  { value: 'day', label: 'Por día' },
  { value: 'week', label: 'Por semana' },
  { value: 'month', label: 'Por mes' },
  { value: 'year', label: 'Por año' },
];

const longestInterval = 30;

export type RepeatFieldProps = {
  value: Repeat | null;
  onChange: (repeat: Repeat | null) => void;
  /** Apart from `onChange`, because the days chosen can move the start. */
  onWeekdays: (weekdays: Weekday[]) => void;
  /** The day the event starts on. */
  start: Day;
  today: Day;
  weekStart: WeekStart;
  /** What a repeat would change besides the rhythm. */
  note?: string;
};

export function RepeatField({
  value,
  onChange,
  onWeekdays,
  start,
  today,
  weekStart,
  note,
}: RepeatFieldProps) {
  const [open, setOpen] = useState(false);

  function choose(every: Choice) {
    onChange(every === 'never' ? null : repeating(every, { ...value, every }));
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
      {note ? (
        <Text variant="footnote" color="textMuted">
          {note}
        </Text>
      ) : null}
      {value ? <IntervalStepper value={value} onChange={onChange} /> : null}
      {value?.every === 'week' ? (
        <WeekdayPicker
          value={weekdaysOf(value, start)}
          onChange={onWeekdays}
          weekStart={weekStart}
        />
      ) : null}
      {value ? (
        <RepeatEnd
          value={value}
          onChange={onChange}
          start={start}
          today={today}
          weekStart={weekStart}
        />
      ) : null}
    </FieldRow>
  );
}

type PartProps = { value: Repeat; onChange: (repeat: Repeat) => void };

function IntervalStepper({ value, onChange }: PartProps) {
  const { interval } = value;
  const step = (by: number) => () => onChange({ ...value, interval: interval + by });

  return (
    <Stepper
      label="Cada cuánto"
      value={paceLabel(value)}
      onLess={interval > 1 ? step(-1) : undefined}
      onMore={interval < longestInterval ? step(1) : undefined}
    />
  );
}

type End = 'never' | 'until' | 'count';

const ends: { value: End; label: string }[] = [
  { value: 'never', label: 'Sin fin' },
  { value: 'until', label: 'Hasta un día' },
  { value: 'count', label: 'Varias veces' },
];

const fewestTimes = 2;
const usualTimes = 10;
const mostTimes = 200;

function endOf({ count, until }: Repeat): End {
  if (count !== null) return 'count';
  return until === null ? 'never' : 'until';
}

type RepeatEndProps = PartProps & Pick<RepeatFieldProps, 'start' | 'today' | 'weekStart'>;

/** When the repeat ends. Both kinds of end begin at the same occurrence. */
function RepeatEnd({ value, onChange, start, today, weekStart }: RepeatEndProps) {
  const { count, until } = value;

  function choose(end: End) {
    onChange({
      ...value,
      count: end === 'count' ? usualTimes : null,
      until: end === 'until' ? dayAt(value, start, usualTimes - 1) : null,
    });
  }

  const step = (from: number, by: number) => () => onChange({ ...value, count: from + by });

  return (
    <>
      <ChipRow
        label="Hasta cuándo"
        on="card"
        bleed={space.md}
        options={ends}
        value={endOf(value)}
        onChange={choose}
      />
      {count === null ? null : (
        <Stepper
          label="Cuántas veces"
          value={`${count} veces`}
          onLess={count > fewestTimes ? step(count, -1) : undefined}
          onMore={count < mostTimes ? step(count, 1) : undefined}
        />
      )}
      {until === null ? null : (
        <MonthPicker
          value={until}
          onChange={(day) => onChange({ ...value, until: day })}
          today={today}
          weekStart={weekStart}
        />
      )}
    </>
  );
}
