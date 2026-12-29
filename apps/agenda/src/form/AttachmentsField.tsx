import { RoundButton, space } from '@rising/ui';
import { Alert, StyleSheet, View } from 'react-native';
import type { Attachment } from '../calendar/model';
import { FileRow } from '../event/FileRow';
import { pickAttachments } from '../files/attachments';
import { FieldAction } from './FieldAction';

export type AttachmentsFieldProps = {
  attachments: readonly Attachment[];
  /** Takes a function, because the person can change the form while the files are copied. */
  onChange: (change: (attachments: readonly Attachment[]) => Attachment[]) => void;
};

/** The files of an event. */
export function AttachmentsField({ attachments, onChange }: AttachmentsFieldProps) {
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

      <FieldAction icon="attach" label="Adjuntar archivo" onPress={() => void add()} />
    </View>
  );
}

function AttachmentRow({ attachment, onRemove }: { attachment: Attachment; onRemove: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.file}>
        <FileRow attachment={attachment} />
      </View>
      <RoundButton
        icon="close"
        label={`Quitar ${attachment.name}`}
        fill="sunken"
        size={32}
        onPress={onRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  file: { flex: 1 },
});
