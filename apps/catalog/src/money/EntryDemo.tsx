import { Button, SegmentedControl, space, useToast } from '@rising/ui';
import { Amount, amountValue, applyKey, NumberPad } from '@rising/ui/money';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';

export function EntryDemo() {
  const toast = useToast();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [text, setText] = useState('');
  const value = amountValue(text);

  const save = () => {
    toast({ text: kind === 'expense' ? 'Gasto guardado' : 'Ingreso guardado', tone: 'success' });
    setText('');
  };

  return (
    <Demo title="Ingreso de monto">
      <SegmentedControl
        segments={[
          { value: 'expense', label: 'Gasto' },
          { value: 'income', label: 'Ingreso' },
        ]}
        value={kind}
        onChange={setKind}
      />
      <View style={styles.amount}>
        <Amount value={value} variant="display" sign="never" tone={text ? 'default' : 'muted'} />
      </View>
      <NumberPad
        onKey={(key) => setText((current) => applyKey(current, key))}
        canConfirm={value > 0}
        onConfirm={save}
      />
      <Button
        label="Borrar"
        size="small"
        variant="plain"
        onPress={() => setText((current) => applyKey(current, 'delete'))}
      />
    </Demo>
  );
}

const styles = StyleSheet.create({
  amount: { alignItems: 'center', paddingVertical: space.xl },
});
