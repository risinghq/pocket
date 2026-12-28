import { Button, ProgressBar } from '@rising/ui';
import { useState } from 'react';
import { Demo } from '../Demo';

const amounts = [0.2, 0.45, 0.8, 1];

export function ProgressDemo() {
  const [step, setStep] = useState(1);

  return (
    <Demo title="Progreso">
      <ProgressBar progress={amounts[step] ?? 0} label="Avance" />
      <Button
        label="Avanzar"
        size="small"
        variant="secondary"
        onPress={() => setStep((step + 1) % amounts.length)}
      />
    </Demo>
  );
}
