import { AppRoot } from '@rising/app';
import { softFontAssets, softLook } from '@rising/ui/soft';
import { NotesProvider } from './data/NotesProvider';
import { openAppStore } from './data/openAppStore';
import { NotesScreen } from './notes/NotesScreen';

export function App() {
  return (
    <AppRoot prepare={openAppStore} look={softLook} fonts={softFontAssets}>
      {(store) => (
        <NotesProvider store={store}>
          <NotesScreen />
        </NotesProvider>
      )}
    </AppRoot>
  );
}
