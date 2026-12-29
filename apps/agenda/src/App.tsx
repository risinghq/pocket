import { AppRoot } from '@rising/app';
import { softFontAssets, softLook } from '@rising/ui/soft';
import { AgendaProvider } from './data/AgendaProvider';
import { openAppStore } from './data/openAppStore';
import type { Store } from './data/store';
import { sweepAttachments } from './files/attachments';
import { prepareReminders } from './phone/reminders';
import { Root } from './Root';

/** Opens the store and deletes the files its events no longer hold, before a form can add one. */
async function openStoreAndSweep(): Promise<Store> {
  const store = await openAppStore();
  const { events } = await store.load();

  try {
    sweepAttachments(events);
  } catch (error) {
    // The files left behind only take space, and the next start tries again.
    console.warn(error);
  }

  return store;
}

async function prepare(): Promise<Store> {
  const [store] = await Promise.all([openStoreAndSweep(), prepareReminders()]);
  return store;
}

export function App() {
  return (
    <AppRoot prepare={prepare} look={softLook} fonts={softFontAssets}>
      {(store) => (
        <AgendaProvider store={store}>
          <Root />
        </AgendaProvider>
      )}
    </AppRoot>
  );
}
