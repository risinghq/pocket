import { Button, HoldButton, useToast } from '@rising/ui';
import { useEffect, useState } from 'react';
import { Demo } from '../Demo';

const SEND_TIME = 1500;

/** A wait the button shows itself, and a deletion that asks for a held finger. */
export function ConfirmDemo() {
  const toast = useToast();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!sending) return undefined;

    const timer = setTimeout(() => setSending(false), SEND_TIME);
    return () => clearTimeout(timer);
  }, [sending]);

  return (
    <Demo title="Espera y confirmación">
      <Button label="Enviar" busy={sending} onPress={() => setSending(true)} />
      <HoldButton
        label="Mantén presionado para borrar"
        onConfirm={() => toast({ text: 'Borrado', tone: 'success' })}
      />
    </Demo>
  );
}
