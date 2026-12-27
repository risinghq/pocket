import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, RoundButton, space, Text, useTheme } from '@rising/ui';
import { Alert, StyleSheet, View } from 'react-native';
import type { Attachment } from '../calendar/model';
import { openAttachment, pickAttachments } from '../files/attachments';

export type AttachmentsFieldProps = {
  attachments: readonly Attachment[];
  /** Takes a function, because the person can change the form while the files are copied. */
  onChange: (change: (attachments: readonly Attachment[]) => Attachment[]) => void;
};

/** The files of an event. */
export function AttachmentsField({ attachments, onChange }: AttachmentsFieldProps) {
  const { colors } = useTheme();

  async function add() {
    try {
      const picked = await pickAttachments();
      if (picked.length > 0) onChange((current) => [...current, ...picked]);
    } catch {
      Alert.alert('No se pudo adjuntar el archivo', 'Inténtalo de nuevo.');
    }
  }

  return (
    <View>
      {attachments.map((attachment) => (
        <AttachmentRow
          key={attachment.id}
          attachment={attachment}
          onRemove={() => onChange((current) => current.filter(({ id }) => id !== attachment.id))}
        />
      ))}

      <PressableScale
        accessibilityLabel="Adjuntar archivo"
        onPress={() => void add()}
        scaleTo={0.98}
        style={styles.row}>
        <Ionicons name="attach" size={iconSize} color={colors.icon} />
        <Text variant="callout" weight="medium" color="textMuted">
          Adjuntar archivo
        </Text>
      </PressableScale>
    </View>
  );
}

function AttachmentRow({ attachment, onRemove }: { attachment: Attachment; onRemove: () => void }) {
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
    <View style={styles.row}>
      <PressableScale
        accessibilityLabel={`Abrir ${name}`}
        onPress={open}
        scaleTo={0.98}
        style={styles.file}>
        <Ionicons name="document-outline" size={iconSize} color={colors.icon} />
        <Text
          variant="callout"
          weight="medium"
          numberOfLines={1}
          ellipsizeMode="middle"
          style={styles.name}>
          {name}
        </Text>
      </PressableScale>
      <RoundButton
        icon="close"
        label={`Quitar ${name}`}
        fill="sunken"
        size={32}
        onPress={onRemove}
      />
    </View>
  );
}

// The size of the icons of the kit's own field rows.
const iconSize = 22;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 },
  file: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 },
  name: { flex: 1 },
});
