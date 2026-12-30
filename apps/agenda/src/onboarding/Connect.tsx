import { Button, Enter } from '@rising/ui';
import { useState } from 'react';
import { SampleDay } from '../components/SampleDay';
import { useAgenda } from '../data/AgendaProvider';
import { Points, type Point } from './Points';
import { Step } from './Step';

const points: Point[] = [
  {
    icon: 'shield-checkmark-outline',
    tone: 'green',
    title: 'Tus eventos siguen en su sitio',
    text: 'agenda solo los lee. Cambia un calendario cuando tú se lo permites.',
  },
  {
    icon: 'eye-off-outline',
    tone: 'lavender',
    title: 'Solo lo que te sirve',
    text: 'Si un calendario ajeno llena tu mes, lo apagamos. Lo enciendes con un toque.',
  },
];

/** Asks for the phone's calendars, after saying what happens to them. */
export function Connect({ onSkip }: { onSkip: () => void }) {
  const { connectPhone } = useAgenda();
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    await connectPhone();
    setBusy(false);
  }

  return (
    <Step
      title="Trae tus calendarios"
      text={
        busy
          ? 'Leyendo tus calendarios. Puede tardar unos segundos.'
          : 'Los de Google, Outlook y otras cuentas de este teléfono, juntos en un solo lugar.'
      }
      actions={
        <>
          <Button label="Conectar mis calendarios" onPress={() => void connect()} busy={busy} />
          <Button label="Ahora no" variant="plain" onPress={onSkip} />
        </>
      }>
      <Enter from="below">
        <SampleDay />
      </Enter>
      <Points points={points} />
    </Step>
  );
}
