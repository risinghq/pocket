import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';
import { quietLook } from '../looks/quiet';
import type { ColorScheme, Colors } from './colors';
import { radii, space } from './layout';
import type { Look } from './look';
import { textStyleIn, type FontWeight, type TextVariant } from './typography';

export type Theme = {
  scheme: ColorScheme;
  colors: Colors;
  /** The style `Text` gives a variant, for a `TextInput`. */
  textStyle: (variant: TextVariant, weight?: FontWeight) => TextStyle;
  space: typeof space;
  radii: typeof radii;
};

const SchemeContext = createContext<ColorScheme | null>(null);
const LookContext = createContext<Look>(quietLook);

type ThemeProviderProps = {
  /** Forces a scheme. Without it the theme follows the system setting. */
  scheme?: ColorScheme;
  /** The app's colors and typeface. The app loads the look's fonts. */
  look?: Look;
  children: ReactNode;
};

export function ThemeProvider({ scheme, look = quietLook, children }: ThemeProviderProps) {
  const system = useColorScheme();
  const resolved = scheme ?? (system === 'dark' ? 'dark' : 'light');

  return (
    <LookContext.Provider value={look}>
      <SchemeContext.Provider value={resolved}>{children}</SchemeContext.Provider>
    </LookContext.Provider>
  );
}

/** The current theme. Outside a ThemeProvider it is the quiet look in the system's scheme. */
export function useTheme(): Theme {
  const provided = useContext(SchemeContext);
  const { palettes, typeface } = useContext(LookContext);
  const system = useColorScheme();
  const scheme = provided ?? (system === 'dark' ? 'dark' : 'light');

  return useMemo(
    () => ({
      scheme,
      colors: palettes[scheme],
      textStyle: (variant, weight) => textStyleIn(typeface, variant, weight),
      space,
      radii,
    }),
    [scheme, palettes, typeface]
  );
}
