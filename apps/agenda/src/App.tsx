import { ThemeProvider } from '@rising/ui';
import { softFontAssets, softLook } from '@rising/ui/soft';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AgendaProvider } from './data/AgendaProvider';
import { openAppStore } from './data/openAppStore';
import type { Store } from './data/store';
import { sweepAttachments } from './files/attachments';
import { prepareReminders } from './reminders';
import { Shell } from './Shell';

void SplashScreen.preventAutoHideAsync();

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

/** Holds the splash screen until the fonts, the database and the reminder channel are ready. */
export function App() {
  const [fontsLoaded] = useFonts(softFontAssets);
  const [store, setStore] = useState<Store>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    Promise.all([openStoreAndSweep(), prepareReminders()]).then(
      ([opened]) => setStore(opened),
      setError
    );
  }, []);

  const ready = fontsLoaded && (store !== undefined || error !== undefined);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Rethrown during render so the failure surfaces as a crash, not a blank screen.
  if (error !== undefined) throw error;
  if (!fontsLoaded || !store) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider look={softLook}>
        <StatusBar style="auto" />
        <AgendaProvider store={store}>
          <Shell />
        </AgendaProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
