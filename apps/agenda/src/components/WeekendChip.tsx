import { Chip, haptic } from '@rising/ui';
import { countLabel } from '../calendar/format';

export type WeekendChipProps = {
  /** How many events the weekend holds. */
  count: number;
  /** Whether the weekend is the page in view. */
  selected: boolean;
  onPress: () => void;
};

/** Turns the week to its weekend and back, and tells what waits there. */
export function WeekendChip({ count, selected, onPress }: WeekendChipProps) {
  return (
    <Chip
      accessibilityRole="checkbox"
      accessibilityLabel={`Fin de semana, ${countLabel(count)}`}
      aria-checked={selected}
      size="small"
      label={count > 0 ? `Fin de semana · ${count}` : 'Fin de semana'}
      selected={selected}
      onPress={() => {
        haptic('selection');
        onPress();
      }}
    />
  );
}
