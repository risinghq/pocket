import { ChoiceSheet } from '@rising/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Scope } from '../calendar/series';

const labels: Record<Scope, string> = {
  one: 'Solo este día',
  following: 'Este y los siguientes',
  all: 'Toda la serie',
};

export type ScopeSheetProps = {
  visible: boolean;
  onClose: () => void;
  scopes: readonly Scope[];
  onChoose: (scope: Scope) => void;
  /** Whether the choice deletes the days instead of changing them. */
  deletes?: boolean;
};

/** Asks how much of a series a change or a deletion reaches. */
export function ScopeSheet({ scopes, deletes = false, ...sheet }: ScopeSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <ChoiceSheet
      {...sheet}
      title={deletes ? '¿Qué quieres eliminar?' : '¿Qué quieres cambiar?'}
      options={scopes.map((scope) => ({ value: scope, label: labels[scope] }))}
      destructive={deletes}
      bottomInset={insets.bottom}
    />
  );
}
