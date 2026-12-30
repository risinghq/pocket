import { Button, Enter } from '@rising/ui';
import { SampleWeeks } from '../components/SampleWeeks';
import { Points, type Point } from './Points';
import { Step } from './Step';

const points: Point[] = [
  {
    icon: 'play-forward-outline',
    tone: 'blue',
    title: 'Primero, lo que sigue',
    text: 'Tus próximos eventos salen arriba, con su hora y su lugar.',
  },
  {
    icon: 'eye-outline',
    tone: 'lavender',
    title: 'Un mes fácil de leer',
    text: 'Cada evento es una palabra corta con el color de su tema.',
  },
  {
    icon: 'lock-closed-outline',
    tone: 'green',
    title: 'Se queda en tu teléfono',
    text: 'No necesitas crear una cuenta ni tener internet.',
  },
];

/** What agenda does. */
export function Welcome({ onNext }: { onNext: () => void }) {
  return (
    <Step
      title="Tu agenda, en calma"
      text="Lo que viene, de un vistazo."
      actions={<Button label="Empezar" onPress={onNext} />}>
      <Enter from="below">
        <SampleWeeks />
      </Enter>
      <Points points={points} />
    </Step>
  );
}
