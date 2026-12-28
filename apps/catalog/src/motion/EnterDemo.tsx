import { Button, Card, Enter, space, Text } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';

const steps = ['Primero', 'Segundo', 'Tercero'];

export function EnterDemo() {
  const [round, setRound] = useState(0);

  return (
    <Demo title="Entrada">
      <View key={round} style={styles.steps}>
        {steps.map((step, order) => (
          <Enter key={step} from="below" order={order} style={styles.step}>
            <Card>
              <Text variant="callout">{step}</Text>
            </Card>
          </Enter>
        ))}
      </View>
      <Button
        label="Repetir la entrada"
        variant="secondary"
        size="small"
        onPress={() => setRound(round + 1)}
      />
    </Demo>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', gap: space.sm },
  step: { flex: 1 },
});
