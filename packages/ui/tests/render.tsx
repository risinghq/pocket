import { render as renderBare } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { ThemeProvider } from '../src';
import { quietLook } from '../src/looks/quiet';

function Theme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider look={quietLook} scheme="light">
      {children}
    </ThemeProvider>
  );
}

/** Renders `ui` in a look, which every component of the kit needs. */
export function render(ui: ReactElement) {
  return renderBare(ui, { wrapper: Theme });
}
