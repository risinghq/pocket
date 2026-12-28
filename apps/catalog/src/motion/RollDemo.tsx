import { Button, Card, RollingNumber, space } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Demo } from '../Demo';

const totals = ['1,280.50', '986.00', '12,047.35'];

export function RollDemo() {
  const [shown, setShown] = useState(0);

  return (
    <Demo title="Número que cambia">
      <Card style={styles.total}>
        <RollingNumber variant="amount" weight="semibold">
          {totals[shown] ?? ''}
        </RollingNumber>
        <Button
          label="Cambiar el total"
          size="small"
          onPress={() => setShown((shown + 1) % totals.length)}
        />
      </Card>
    </Demo>
  );
}

const styles = StyleSheet.create({
  total: { gap: space.sm },
});
