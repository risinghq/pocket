import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Note, Store } from './store';

export interface Notes {
  notes: Note[];
  addNote: (text: string) => Promise<void>;
}

const NotesContext = createContext<Notes | null>(null);

/** Holds what the store has, and the actions that change it. */
export function NotesProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [notes, setNotes] = useState<Note[] | null>(null);

  useEffect(() => {
    let current = true;

    void store.notes().then((loaded) => {
      if (current) setNotes(loaded);
    });

    return () => {
      current = false;
    };
  }, [store]);

  const addNote = useCallback(
    async (text: string) => {
      await store.addNote(text);
      setNotes(await store.notes());
    },
    [store]
  );

  const value = useMemo(() => notes && { notes, addNote }, [notes, addNote]);

  if (!value) return null;

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes(): Notes {
  const notes = useContext(NotesContext);
  if (!notes) throw new Error('useNotes needs a NotesProvider above it.');
  return notes;
}
