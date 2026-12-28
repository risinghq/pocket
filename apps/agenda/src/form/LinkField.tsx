import { Chip, FieldInput, space } from '@rising/ui';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { webAddress } from '../calendar/invitation';

export type LinkFieldProps = {
  value: string;
  /** The link the event already has, which can be opened. */
  saved: string;
  onChange: (link: string) => void;
};

/** The video call of an event, with a way into it once it is saved. */
export function LinkField({ value, saved, onChange }: LinkFieldProps) {
  function open() {
    Linking.openURL(webAddress(saved)).catch(() => {
      Alert.alert('No se pudo abrir el enlace', saved);
    });
  }

  return (
    <View style={styles.link}>
      <View style={styles.input}>
        <FieldInput
          icon="videocam-outline"
          placeholder="Agregar videollamada"
          value={value}
          onChangeText={onChange}
          autoCapitalize="none"
          autoCorrect={false}
          inputMode="url"
        />
      </View>
      {saved && value === saved ? <Chip label="Unirse" selected onPress={open} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: { flex: 1 },
});
