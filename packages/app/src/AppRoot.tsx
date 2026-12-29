import { ThemeProvider, type Look } from '@rising/ui';
import { useFonts, type FontSource } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

void SplashScreen.preventAutoHideAsync();

type Preparation<Ready> =
  | { status: 'pending' }
  | { status: 'ready'; value: Ready }
  | { status: 'failed'; error: unknown };

/** Runs `prepare` once, when the app mounts. */
function usePreparation<Ready>(prepare: () => Promise<Ready>): Preparation<Ready> {
  const [preparation, setPreparation] = useState<Preparation<Ready>>({ status: 'pending' });

  useEffect(() => {
    prepare().then(
      (value) => setPreparation({ status: 'ready', value }),
      (error: unknown) => setPreparation({ status: 'failed', error })
    );
  }, [prepare]);

  return preparation;
}

export type AppRootProps<Ready> = {
  /** Opens what the app needs before its first frame. Define it outside the component. */
  prepare: () => Promise<Ready>;
  /** The app's colors and typeface, from an entry of `@rising/ui` such as `@rising/ui/soft`. */
  look: Look;
  /** The font files of `look`, from the same entry. */
  fonts: Record<string, FontSource>;
  /** Draws the app with what `prepare` returned. */
  children: (ready: Ready) => ReactNode;
};

/** The frame of an app: holds the splash screen until the fonts and `prepare` are done. */
export function AppRoot<Ready>({ prepare, look, fonts, children }: AppRootProps<Ready>) {
  const [fontsLoaded] = useFonts(fonts);
  const preparation = usePreparation(prepare);
  const settled = fontsLoaded && preparation.status !== 'pending';

  useEffect(() => {
    if (settled) void SplashScreen.hideAsync();
  }, [settled]);

  // Rethrown during render so the failure surfaces as a crash, not a blank screen.
  if (preparation.status === 'failed') throw preparation.error;
  if (!fontsLoaded || preparation.status === 'pending') return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider look={look}>
        <StatusBar style="auto" />
        {children(preparation.value)}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
