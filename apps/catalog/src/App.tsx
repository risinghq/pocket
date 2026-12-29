import { ThemeProvider, ToastProvider, type ColorScheme } from '@rising/ui';
import { quietFontAssets, quietLook } from '@rising/ui/quiet';
import { softFontAssets, softLook } from '@rising/ui/soft';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Catalog } from './Catalog';
import type { LookName } from './CatalogHeader';

const looks = { quiet: quietLook, soft: softLook };

export function App() {
  const [fontsLoaded] = useFonts({ ...quietFontAssets, ...softFontAssets });
  const system = useColorScheme();
  const [scheme, setScheme] = useState<ColorScheme>(() => (system === 'dark' ? 'dark' : 'light'));
  const [look, setLook] = useState<LookName>('quiet');

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider look={looks[look]} scheme={scheme}>
        <ToastProvider>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Catalog scheme={scheme} onScheme={setScheme} look={look} onLook={setLook} />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
