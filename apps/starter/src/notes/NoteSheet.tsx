import { Button, FieldGroup, FieldInput, Sheet, space } from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotes } from '../data/NotesProvider';

/** Writes one note. */
export function NoteSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { addNote } = useNotes();
  const insets = useSafeAreaInsets();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const written = text.trim();

  async function save() {
    await addNote(written);
    onClose();
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onShown={() => input.current?.focus()}
      title="Nueva nota"
      bottomInset={insets.bottom}>
      <View style={styles.form}>
        <FieldGroup>
          <FieldInput
            ref={input}
            icon="create-outline"
            placeholder="Nota"
            value={text}
            onChangeText={setText}
            autoCapitalize="sentences"
          />
        </FieldGroup>
        <Button label="Guardar" disabled={written === ''} onPress={() => void save()} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
});
