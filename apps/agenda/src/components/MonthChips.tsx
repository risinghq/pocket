import { Chip, ChipRow } from '@rising/ui';
import { useState } from 'react';
import { monthFields, type Day } from '../calendar/dates';
import { shortMonth } from '../calendar/format';
import { pageMargin } from '../layout';

const yearsAround = 5;

/** The months of a year, behind a chip that swaps them for the years around it. */
export function MonthChips({ month, onChange }: { month: Day; onChange: (month: Day) => void }) {
  const [choosingYear, setChoosingYear] = useState(false);
  const { year, index } = monthFields(month);

  const months = Array.from({ length: 12 }, (_, position) => ({
    value: String(position),
    label: shortMonth(new Date(year, position, 1).getTime()),
  }));
  const years = Array.from({ length: yearsAround * 2 + 1 }, (_, position) => {
    const label = String(year - yearsAround + position);
    return { value: label, label };
  });

  if (choosingYear) {
    return (
      <ChipRow
        key="years"
        label="Año"
        tone="solid"
        bleed={pageMargin}
        options={years}
        value={String(year)}
        onChange={(chosen) => {
          setChoosingYear(false);
          onChange(new Date(Number(chosen), index, 1).getTime());
        }}
      />
    );
  }

  return (
    <ChipRow
      key="months"
      label="Mes"
      tone="solid"
      bleed={pageMargin}
      leading={
        <Chip
          label={String(year)}
          accessibilityLabel={`Año ${year}, cambiar`}
          trailingIcon="chevron-down"
          onPress={() => setChoosingYear(true)}
        />
      }
      options={months}
      value={String(index)}
      onChange={(chosen) => onChange(new Date(year, Number(chosen), 1).getTime())}
    />
  );
}
