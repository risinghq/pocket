import { describe, expect, it, jest } from '@jest/globals';
import { quietLook } from '@rising/ui/quiet';
import { render, screen } from '@testing-library/react-native';
import { Component, type ReactNode } from 'react';
import { Text } from 'react-native';
import { AppRoot } from '../src';

// The provider draws nothing until the phone reports its insets, and Jest has no phone.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default
);

class Crash extends Component<{ children: ReactNode }, { message?: string }> {
  state: { message?: string } = {};

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <Text>{this.state.message}</Text> : this.props.children;
  }
}

const open = () => Promise.resolve('the store');
const openForever = () => new Promise<string>(() => {});
const failToOpen = () => Promise.reject<string>(new Error('the database is broken'));

function renderRoot(prepare: () => Promise<string>) {
  return render(
    <Crash>
      <AppRoot prepare={prepare} look={quietLook} fonts={{}}>
        {(store) => <Text>{`app with ${store}`}</Text>}
      </AppRoot>
    </Crash>
  );
}

describe('AppRoot', () => {
  it('draws the app with what it prepared', async () => {
    await renderRoot(open);

    expect(await screen.findByText('app with the store')).toBeOnTheScreen();
  });

  it('draws nothing while it prepares', async () => {
    await renderRoot(openForever);

    expect(screen.toJSON()).toBeNull();
  });

  it('crashes when the preparation fails, instead of staying blank', async () => {
    await renderRoot(failToOpen);

    expect(await screen.findByText('the database is broken')).toBeOnTheScreen();
  });
});
