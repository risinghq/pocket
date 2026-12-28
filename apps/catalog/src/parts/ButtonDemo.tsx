import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, RoundButton, space, useTheme, useToast } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';

export function ButtonDemo() {
  const { colors } = useTheme();
  const toast = useToast();

  return (
    <Demo title="Botones">
      <Button label="Guardar" onPress={() => toast({ text: 'Guardado', tone: 'success' })} />
      <Button label="Cancelar" variant="secondary" />
      <Button label="Sin conexión" disabled />
      <View style={styles.row}>
        <Button label="Semana" size="small" variant="secondary" />
        <Button
          label="Nuevo"
          size="small"
          icon={<Ionicons name="add" size={16} color={colors.onAccent} />}
        />
        <Button label="Ver todo" size="small" variant="plain" />
      </View>
      <View style={styles.row}>
        <RoundButton icon="menu" label="Menú" />
        <RoundButton icon="search" label="Buscar" />
        <RoundButton icon="add" label="Nuevo" fill="accent" size={56} />
      </View>
    </Demo>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
});
