import { describe, expect, it } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { NotesScreen } from '../src/notes/NotesScreen';
import { freshStore, renderWith } from './render';

describe('writing a note', () => {
  it('lists the note and keeps it in the store', async () => {
    const user = userEvent.setup();
    const store = await freshStore();
    await renderWith(store, <NotesScreen />);

    await user.press(await screen.findByRole('button', { name: 'Escribir una nota' }));
    await user.type(screen.getByLabelText('Nota'), ' Comprar pan ');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Comprar pan')).toBeOnTheScreen();
    expect(screen.queryByText('Aún no hay notas')).not.toBeOnTheScreen();
    expect(await store.notes()).toMatchObject([{ text: 'Comprar pan' }]);
  });

  it('does not save an empty one', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(), <NotesScreen />);

    await user.press(await screen.findByRole('button', { name: 'Nueva nota' }));
    await user.type(screen.getByLabelText('Nota'), '  ');

    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  });
});
