import { BarChart, PeriodPicker, useToast, type ChartBar } from '@rising/ui';
import { useState } from 'react';
import { Demo } from '../Demo';

const week: ChartBar[] = [
  { key: 'mon', label: 'L', value: 42 },
  { key: 'tue', label: 'M', value: 18 },
  { key: 'wed', label: 'X', value: 0 },
  { key: 'thu', label: 'J', value: 64 },
  { key: 'fri', label: 'V', value: 31, current: true },
  { key: 'sat', label: 'S', value: 0, future: true },
  { key: 'sun', label: 'D', value: 0, future: true },
];

const elapsed = week.filter((bar) => !bar.future);
const average = elapsed.reduce((sum, bar) => sum + bar.value, 0) / elapsed.length;

const minutes = (value: number) => `${Math.round(value)} min`;

export function ChartDemo() {
  const toast = useToast();
  const [weeksAgo, setWeeksAgo] = useState(0);

  return (
    <Demo title="Gráfico">
      <PeriodPicker
        title={weekTitle(weeksAgo)}
        onPrevious={() => setWeeksAgo(weeksAgo + 1)}
        onNext={() => setWeeksAgo(weeksAgo - 1)}
        canNext={weeksAgo > 0}
      />
      <BarChart
        bars={week}
        average={average}
        formatValue={minutes}
        onSelect={(bar) => toast({ text: `${bar.label}: ${minutes(bar.value)}` })}
      />
    </Demo>
  );
}

function weekTitle(weeksAgo: number): string {
  if (weeksAgo === 0) return 'Esta semana';

  return weeksAgo === 1 ? 'Hace 1 semana' : `Hace ${weeksAgo} semanas`;
}
