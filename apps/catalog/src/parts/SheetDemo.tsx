import { Button, ChipRow, ChoiceSheet, Field, Sheet, useSheet, useToast } from '@rising/ui';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Demo } from '../Demo';

const times = ['Hoy', 'Mañana', 'El lunes'].map((label) => ({ value: label, label }));

/** The two short sheets. `PageSheet`, for a long form, is on the forms page. */
export function SheetDemo() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const form = useSheet();
  const question = useSheet();
  const [time, setTime] = useState('Hoy');

  const save = () => {
    form.hide();
    toast({ text: `Te avisamos: ${time.toLowerCase()}`, tone: 'success' });
  };

  return (
    <Demo title="Hojas">
      <Button label="Abrir hoja" variant="secondary" onPress={() => form.show()} />
      <Button label="Hacer una pregunta" variant="secondary" onPress={() => question.show()} />
      <Sheet
        visible={form.open}
        onClose={form.hide}
        onBack={form.hide}
        title="Nuevo recordatorio"
        bottomInset={insets.bottom}>
        <Field label="Cuándo">
          <ChipRow label="Cuándo" options={times} value={time} onChange={setTime} />
        </Field>
        <Button label="Guardar" onPress={save} />
      </Sheet>
      <ChoiceSheet
        visible={question.open}
        onClose={question.hide}
        title="¿Qué quieres cambiar?"
        options={[
          { value: 'one', label: 'Solo este día' },
          { value: 'all', label: 'Toda la serie' },
        ]}
        onChoose={question.hide}
        bottomInset={insets.bottom}
      />
    </Demo>
  );
}
