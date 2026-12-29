import { memoryDatabase } from '@rising/store/testing';
import { ThemeProvider } from '@rising/ui';
import { softLook } from '@rising/ui/soft';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotesProvider } from '../src/data/NotesProvider';
import { openStore, type Store } from '../src/data/store';

// Jest has no native window to measure, so the provider starts from a phone's metrics.
const phone = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

/** An empty in-memory store. */
export function freshStore(): Promise<Store> {
  let next = 0;
  return openStore(memoryDatabase(), { newId: () => `id-${++next}` });
}

/** Renders `ui` with the app's providers over `store`. */
export function renderWith(store: Store, ui: ReactNode) {
  return render(
    <SafeAreaProvider initialMetrics={phone}>
      <ThemeProvider look={softLook} scheme="light">
        <NotesProvider store={store}>{ui}</NotesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
