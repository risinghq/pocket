import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { Alert } from 'react-native';
import { sweepAttachments } from '../src/files/attachments';
import { Shell } from '../src/Shell';
import { recorderOf, type Recorder } from './native';
import { freshStore, renderWith } from './render';
import { meeting, now } from './samples';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

// jest-expo keeps the files of expo-file-system in memory.
const picker = getDocumentAsync as unknown as Recorder;
const crypto = recorderOf<'randomUUID'>('expo-crypto', 'ExpoCrypto');

/** The person picks files, which the picker leaves in the cache. Their ids are `a`, `b` and so on. */
function picks(...names: string[]) {
  const assets = names.map((name, index) => {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    file.write(`the text of ${name}`);

    crypto.randomUUID.mockReturnValueOnce('abc'[index]);
    return { uri: file.uri, name, mimeType: 'application/pdf' };
  });

  picker.mockResolvedValueOnce({ canceled: false, assets });
}

function kept(id: string, name: string): File {
  return new File(Paths.document, 'attachments', id, name);
}

beforeEach(() => {
  jest
    .spyOn(Alert, 'alert')
    .mockClear()
    .mockImplementation(() => {});
});

describe('the files of an event', () => {
  it('are copied, listed and saved with it', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await renderWith(store, <Shell />);
    picks('Informe.pdf', 'Borrador.pdf');

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.type(screen.getByLabelText('Título'), 'Reunión');
    await user.press(screen.getByRole('button', { name: 'Más opciones' }));
    await user.press(screen.getByRole('button', { name: 'Adjuntar archivo' }));
    await user.press(await screen.findByRole('button', { name: 'Quitar Borrador.pdf' }));
    await user.press(screen.getByRole('switch', { name: 'Mostrar como ocupado' }));
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(async () => {
      expect((await store.load()).events).toMatchObject([
        { attachments: [{ id: 'a', name: 'Informe.pdf', type: 'application/pdf' }], busy: false },
      ]);
    });
    expect(kept('a', 'Informe.pdf').textSync()).toBe('the text of Informe.pdf');
  });

  it('leave the form as it was when the phone cannot read one', async () => {
    const user = userEvent.setup();
    await renderWith(await freshStore(now), <Shell />);
    picker.mockRejectedValueOnce(new Error('unreadable'));

    await user.press(await screen.findByRole('button', { name: 'Nuevo evento' }));
    await user.press(screen.getByRole('button', { name: 'Más opciones' }));
    await user.press(screen.getByRole('button', { name: 'Adjuntar archivo' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('No se pudo adjuntar el archivo', expect.anything())
    );
    expect(screen.queryByRole('button', { name: /^Abrir/ })).toBeNull();
  });

  it('are deleted once no event holds them', () => {
    for (const id of ['held', 'dropped']) {
      kept(id, 'Informe.pdf').create({ intermediates: true });
    }

    sweepAttachments([
      { ...meeting, id: 'e', attachments: [{ id: 'held', name: 'Informe.pdf', type: null }] },
    ]);

    expect(kept('held', 'Informe.pdf').exists).toBe(true);
    expect(kept('dropped', 'Informe.pdf').exists).toBe(false);
  });
});
