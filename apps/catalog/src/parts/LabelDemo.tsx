import { AvatarStack, Badge, Card, space, Text, toneNames } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';
import { toneLabels } from '../toneLabels';

export function LabelDemo() {
  return (
    <Demo title="Etiquetas">
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text variant="headline">Colores</Text>
          <AvatarStack names={['Ana Ruiz', 'Luis Paz', 'Eva Soto', 'Raúl Díaz']} />
        </View>
        <View style={styles.badges}>
          {toneNames.map((tone) => (
            <Badge key={tone} label={toneLabels[tone]} tone={tone} />
          ))}
          <Badge label="Con borde" tone="blue" outlined />
        </View>
      </Card>
    </Demo>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
