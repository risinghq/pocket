import { AppRoot } from '@rising/app';
import { quietFontAssets, quietLook } from '@rising/ui/quiet';
import { prepareChimes } from './chimes';
import { FocoProvider } from './data/FocoProvider';
import { openAppStore } from './data/openAppStore';
import type { Store } from './data/store';
import { Root } from './Root';

async function prepare(): Promise<Store> {
  const [store] = await Promise.all([openAppStore(), prepareChimes()]);
  return store;
}

export function App() {
  return (
    <AppRoot prepare={prepare} look={quietLook} fonts={quietFontAssets}>
      {(store) => (
        <FocoProvider store={store}>
          <Root />
        </FocoProvider>
      )}
    </AppRoot>
  );
}
