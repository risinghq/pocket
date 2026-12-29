import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Button, Expand, HoldButton, RollingNumber } from '../src';
import { render } from './render';

describe('Button', () => {
  it('ignores presses while its work runs', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<Button label="Enviar" onPress={onPress} busy />);

    const button = screen.getByRole('button', { name: 'Enviar' });
    await user.press(button);

    expect(button).toBeBusy();
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('HoldButton', () => {
  const label = 'Mantén presionado para borrar';

  it('acts only when it is held to the end', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    await render(<HoldButton label={label} onConfirm={onConfirm} />);
    const button = screen.getByRole('button', { name: label });

    await user.longPress(button, { duration: 300 });
    expect(onConfirm).not.toHaveBeenCalled();

    await user.longPress(button, { duration: 1300 });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('acts on the double tap of a screen reader', async () => {
    const onConfirm = jest.fn();
    await render(<HoldButton label={label} onConfirm={onConfirm} />);

    await fireEvent(screen.getByRole('button', { name: label }), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('Expand', () => {
  it('keeps its content until it has closed', async () => {
    const { rerender } = await render(
      <Expand open>
        <Text>Cada semana</Text>
      </Expand>
    );

    await rerender(<Expand open={false}>{null}</Expand>);
    expect(screen.getByText('Cada semana')).toBeOnTheScreen();

    await waitFor(() => expect(screen.queryByText('Cada semana')).toBeNull());
  });
});

describe('RollingNumber', () => {
  it('reads as one number', async () => {
    await render(<RollingNumber>1,234.50</RollingNumber>);

    expect(screen.getByLabelText('1,234.50')).toBeOnTheScreen();
  });
});
