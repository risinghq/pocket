import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';
import type { ColorScheme, Colors } from './colors';
import { radii, space } from './layout';
import type { FontWeight, Look } from './look';
import { textStyleIn, type TextVariant } from './typography';

export type Theme = {
  scheme: ColorScheme;
  colors: Colors;
  /** The style `Text` gives a variant, for a `TextInput`. */
  textStyle: (variant: TextVariant, weight?: FontWeight) => TextStyle;
  space: typeof space;
  radii: typeof radii;
};

const ThemeContext = createContext<Theme | null>(null);

type ThemeProviderProps = {
  /** The app's colors and typeface. The app loads the look's fonts. */
  look: Look;
  /** Forces a scheme. Without it the theme follows the system setting. */
  scheme?: ColorScheme;
  children: ReactNode;
};

export function ThemeProvider({ look, scheme: forced, children }: ThemeProviderProps) {
  const system = useColorScheme();
  const scheme = forced ?? (system === 'dark' ? 'dark' : 'light');

  const theme = useMemo(
    (): Theme => ({
      scheme,
      colors: look.palettes[scheme],
      textStyle: (variant, weight) => textStyleIn(look.typeface, variant, weight),
      space,
      radii,
    }),
    [look, scheme]
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme needs a ThemeProvider above it.');
  return theme;
}
