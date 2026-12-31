import { memoryDatabase } from '@rising/store/testing';
import { ThemeProvider } from '@rising/ui';
import { softLook } from '@rising/ui/soft';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AgendaProvider } from '../src/data/AgendaProvider';
import { unseenAtStart } from '../src/data/phoneView';
import { openStore, type Store } from '../src/data/store';
import { openPhone } from '../src/phone/openPhone';
import { recorderOf } from './native';

// The person allowed notifications.
export const allowed = { status: 'granted', granted: true, canAskAgain: true, expires: 'never' };
export const permissions = recorderOf<'getPermissionsAsync' | 'requestPermissionsAsync'>(
  'expo-notifications',
  'NotificationPermissionsModule'
);
permissions.getPermissionsAsync.mockResolvedValue(allowed);
permissions.requestPermissionsAsync.mockResolvedValue(allowed);

// Jest has no native window to measure, so the provider starts from a phone's metrics.
const phone = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

/** An empty in-memory store whose clock stands at `now`. */
export function freshStore(now: number): Promise<Store> {
  let next = 0;
  return openStore(memoryDatabase(), { newId: () => `id-${++next}`, now: () => now });
}

/** Renders `ui` with the app's providers over `store`. */
export async function renderWith(store: Store, ui: ReactNode) {
  const loaded = await store.load();
  const openedPhone = await openPhone(store.now(), unseenAtStart(loaded));

  return render(
    <SafeAreaProvider initialMetrics={phone}>
      <ThemeProvider look={softLook} scheme="light">
        <AgendaProvider store={store} loaded={loaded} openedPhone={openedPhone}>
          {ui}
        </AgendaProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
