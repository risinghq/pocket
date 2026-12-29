import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { quietLook } from '../looks/quiet';
import { softLook } from '../looks/soft';
import { ThemeProvider, useTheme } from './ThemeProvider';

function Probe() {
  const { scheme, colors } = useTheme();
  return <Text>{`${scheme} ${colors.background}`}</Text>;
}

describe('ThemeProvider', () => {
  it('gives its subtree the forced scheme in the colors of the look', async () => {
    await render(
      <ThemeProvider look={softLook} scheme="dark">
        <Probe />
      </ThemeProvider>
    );

    expect(screen.getByText(`dark ${softLook.palettes.dark.background}`)).toBeOnTheScreen();
  });

  it('follows the system without a forced scheme', async () => {
    await render(
      <ThemeProvider look={quietLook}>
        <Probe />
      </ThemeProvider>
    );

    expect(screen.getByText(`light ${quietLook.palettes.light.background}`)).toBeOnTheScreen();
  });
});
