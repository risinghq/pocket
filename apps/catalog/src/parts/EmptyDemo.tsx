import { EmptyState, useToast } from '@rising/ui';
import { Demo } from '../Demo';

export function EmptyDemo() {
  const toast = useToast();

  return (
    <Demo title="Vacío">
      <EmptyState
        emoji="🧾"
        title="Aún no hay nada"
        message="Agrega lo primero y aparecerá aquí."
        actionLabel="Agregar"
        onAction={() => toast({ text: 'Agregar' })}
      />
    </Demo>
  );
}
