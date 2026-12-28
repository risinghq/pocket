import { space, Text, tints, useToast } from '@rising/ui';
import { Amount, DayHeader, TransactionRow } from '@rising/ui/money';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';

export function LogDemo() {
  const toast = useToast();
  const remove = () => toast({ text: 'Gasto borrado', tone: 'success' });

  return (
    <Demo title="Registro">
      <View style={styles.total}>
        <Text variant="caption" weight="semibold" color="textMuted">
          NETO ESTE MES
        </Text>
        <Amount value={1137.45} variant="display" sign="always" />
      </View>
      <View>
        <DayHeader title="Hoy" total={-24.3} />
        <TransactionRow
          title="Almuerzo"
          subtitle="13:05"
          emoji="🍜"
          color={tints.orange}
          amount={-18.5}
          onLongPress={remove}
        />
        <TransactionRow
          title="Taxi"
          subtitle="09:12"
          emoji="🚕"
          color={tints.yellow}
          amount={-5.8}
        />
        <DayHeader title="Ayer" total={1200} />
        <TransactionRow
          title="Sueldo"
          subtitle="08:00"
          emoji="💼"
          color={tints.green}
          amount={1200}
        />
      </View>
    </Demo>
  );
}

const styles = StyleSheet.create({
  total: { alignItems: 'center', gap: space.xs, paddingVertical: space.lg },
});
