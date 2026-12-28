import { Chip, ChipRow, SegmentedControl } from '@rising/ui';
import { useState } from 'react';
import { Demo } from '../Demo';

const months = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'].map((label) => ({
  value: label,
  label,
}));

const spans = [
  { value: 'day', label: 'Día' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
] as const;

/** The controls that pick one of a few: a sliding thumb, and chips that scroll. */
export function SwitcherDemo() {
  const [span, setSpan] = useState<(typeof spans)[number]['value']>('month');
  const [month, setMonth] = useState('Ago');

  return (
    <Demo title="Selectores">
      <SegmentedControl label="Vista" segments={spans} value={span} onChange={setSpan} />
      <SegmentedControl
        variant="floating"
        label="Vista flotante"
        segments={spans}
        value={span}
        onChange={setSpan}
      />
      <ChipRow
        label="Mes"
        tone="solid"
        leading={<Chip label="2026" trailingIcon="chevron-down" />}
        options={months}
        value={month}
        onChange={setMonth}
      />
    </Demo>
  );
}
