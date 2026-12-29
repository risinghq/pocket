import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, space, Text, useTheme } from '@rising/ui';
import { Alert, StyleSheet } from 'react-native';
import type { Attachment } from '../calendar/model';
import { openAttachment } from '../files/attachments';

/** A file of an event, which a tap opens. */
export function FileRow({ attachment }: { attachment: Attachment }) {
  const { colors } = useTheme();
  const { name } = attachment;

  function open() {
    openAttachment(attachment).catch(() => {
      Alert.alert(
        'No se pudo abrir el archivo',
        'Puede que el teléfono no tenga una aplicación para este tipo de archivo.'
      );
    });
  }

  return (
    <PressableScale
      accessibilityLabel={`Abrir ${name}`}
      onPress={open}
      scaleTo={0.98}
      style={styles.file}>
      <Ionicons name="document-outline" size={22} color={colors.icon} />
      <Text
        variant="callout"
        weight="medium"
        numberOfLines={1}
        ellipsizeMode="middle"
        style={styles.name}>
        {name}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  file: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 },
  name: { flex: 1 },
});
