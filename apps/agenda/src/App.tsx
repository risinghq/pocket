import { AppRoot } from '@rising/app';
import { softFontAssets, softLook } from '@rising/ui/soft';
import type { StoredAgenda } from './calendar/model';
import { AgendaProvider } from './data/AgendaProvider';
import { openAppStore } from './data/openAppStore';
import type { Store } from './data/store';
import { sweepAttachments } from './files/attachments';
import { prepareReminders } from './phone/reminders';
import { Root } from './Root';

type Opened = { store: Store; loaded: StoredAgenda };

/** Opens the store and deletes the files its events no longer hold, before a form can add one. */
async function openStoreAndSweep(): Promise<Opened> {
  const store = await openAppStore();
  const loaded = await store.load();

  try {
    sweepAttachments(loaded.events);
  } catch (error) {
    // The files left behind only take space, and the next start tries again.
    console.warn(error);
  }

  return { store, loaded };
}

async function prepare(): Promise<Opened> {
  const [opened] = await Promise.all([openStoreAndSweep(), prepareReminders()]);
  return opened;
}

export function App() {
  return (
    <AppRoot prepare={prepare} look={softLook} fonts={softFontAssets}>
      {({ store, loaded }) => (
        <AgendaProvider store={store} loaded={loaded}>
          <Root />
        </AgendaProvider>
      )}
    </AppRoot>
  );
}
