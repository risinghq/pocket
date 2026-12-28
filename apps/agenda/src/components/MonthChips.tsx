import { Chip, ChipRow } from '@rising/ui';
import { useState } from 'react';
import { monthFields, type Day } from '../calendar/dates';
import { monthName, shortMonth } from '../calendar/format';
import { pageMargin } from '../layout';

const yearsAround = 5;

export type MonthChipsProps = {
  month: Day;
  today: Day;
  onChange: (month: Day) => void;
};

/** The months, one row that runs from year to year, behind a chip that jumps to another year. */
export function MonthChips({ month, today, onChange }: MonthChipsProps) {
  const [choosingYear, setChoosingYear] = useState(false);
  const { year, index } = monthFields(month);

  // The row holds the years next to `middle`, and moves only when the month leaves them.
  // A row that moved with every January would jump under the finger.
  const [middle, setMiddle] = useState(year);
  if (Math.abs(year - middle) > 1) setMiddle(year);

  if (choosingYear) {
    return (
      <ChipRow
        key="years"
        label="Año"
        tone="solid"
        bleed={pageMargin}
        options={yearOptions(year)}
        value={String(year)}
        onChange={(chosen) => {
          setChoosingYear(false);
          setMiddle(Number(chosen));
          onChange(new Date(Number(chosen), index, 1).getTime());
        }}
      />
    );
  }

  return (
    <ChipRow
      key={`months ${middle}`}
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
      options={monthOptions(middle, monthFields(today).year)}
      value={String(month)}
      onChange={(chosen) => onChange(Number(chosen))}
    />
  );
}

function yearOptions(year: number) {
  return Array.from({ length: yearsAround * 2 + 1 }, (_, position) => {
    const label = String(year - yearsAround + position);
    return { value: label, label };
  });
}

/** Three years of months. The January of a year other than this one says which. */
function monthOptions(middle: number, thisYear: number) {
  return Array.from({ length: 36 }, (_, position) => {
    const month = new Date(middle - 1, position, 1).getTime();
    const { year, index } = monthFields(month);
    const name = shortMonth(month);

    return {
      value: String(month),
      label: index === 0 && year !== thisYear ? `${name} ${year}` : name,
      spoken: `${monthName(month)} ${year}`,
    };
  });
}
