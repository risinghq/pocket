import { Screen } from '@rising/app';
import { EmptyState, ListRow, ListSection, RoundButton, useSheet } from '@rising/ui';
import { useNotes } from '../data/NotesProvider';
import { NoteSheet } from './NoteSheet';

/** Every note, newest first, and the way to add one. */
export function NotesScreen() {
  const { notes } = useNotes();
  const sheet = useSheet();

  return (
    <>
      <Screen
        title="Notas"
        trailing={<RoundButton icon="add" label="Nueva nota" onPress={() => sheet.show()} />}>
        {notes.length > 0 ? (
          <ListSection>
            {notes.map((note) => (
              <ListRow key={note.id} title={note.text} />
            ))}
          </ListSection>
        ) : (
          <EmptyState
            emoji="📝"
            title="Aún no hay notas"
            message="Escribe la primera y aparecerá aquí."
            actionLabel="Escribir una nota"
            onAction={() => sheet.show()}
          />
        )}
      </Screen>
      <NoteSheet key={sheet.session} visible={sheet.open} onClose={sheet.hide} />
    </>
  );
}
