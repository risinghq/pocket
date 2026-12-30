import { Button } from '@rising/ui';
import { useState } from 'react';
import { homesForNew } from '../calendar/model';
import { NewEventsChoice } from '../calendars/NewEventsChoice';
import { useAgenda } from '../data/AgendaProvider';
import { Step } from './Step';

/** Where new events go. It starts on the main calendar of an account, which other devices show too. */
export function ChooseHome() {
  const { agenda, sendNewEventsTo, updateSettings } = useAgenda();
  const homes = homesForNew(agenda);
  const [home, setHome] = useState(homes[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  async function finish() {
    setBusy(true);
    const kept = (await sendNewEventsTo(home)) && (await updateSettings({ onboarded: true }));
    if (!kept) setBusy(false);
  }

  return (
    <Step
      title="¿Dónde guardamos lo nuevo?"
      text="Lo que guardas en el calendario de una cuenta también sale en tus otros dispositivos. Puedes cambiarlo en cada evento."
      actions={<Button label="Listo" onPress={() => void finish()} busy={busy} />}>
      <NewEventsChoice calendars={homes} value={home} onChange={setHome} />
    </Step>
  );
}
