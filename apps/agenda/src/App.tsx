import { AppRoot } from '@rising/app';
import { softFontAssets, softLook } from '@rising/ui/soft';
import type { StoredAgenda } from './calendar/model';
import { AgendaProvider } from './data/AgendaProvider';
import { openAppStore } from './data/openAppStore';
import { unseenAtStart } from './data/phoneView';
import type { Store } from './data/store';
import { sweepAttachments } from './files/attachments';
import { openPhone, type OpenPhone } from './phone/openPhone';
import { prepareReminders } from './phone/reminders';
import { Root } from './Root';

type Opened = { store: Store; loaded: StoredAgenda; phone: OpenPhone };

/** Deletes the files the events no longer hold. Call it before a form can add one. */
function sweep({ events }: StoredAgenda) {
  try {
    sweepAttachments(events);
  } catch (error) {
    // The files left behind only take space, and the next start tries again.
    console.warn(error);
  }
}

async function openAgenda(): Promise<Opened> {
  const store = await openAppStore();
  const loaded = await store.load();

  // The system reads the calendars while the files are swept here.
  const opening = openPhone(store.now(), unseenAtStart(loaded));
  sweep(loaded);

  return { store, loaded, phone: await opening };
}

async function prepare(): Promise<Opened> {
  const [opened] = await Promise.all([openAgenda(), prepareReminders()]);
  return opened;
}

export function App() {
  return (
    <AppRoot prepare={prepare} look={softLook} fonts={softFontAssets}>
      {({ store, loaded, phone }) => (
        <AgendaProvider store={store} loaded={loaded} openedPhone={phone}>
          <Root />
        </AgendaProvider>
      )}
    </AppRoot>
  );
}
