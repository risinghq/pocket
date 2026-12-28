import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { radii, space } from '../theme/layout';
import { durations } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { PressableScale } from './PressableScale';
import { Text, type ColorName } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'plain';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'regular' | 'small';
  icon?: ReactNode;
  disabled?: boolean;
  /** Whether the button's work is running: a spinner takes the label's place and presses do nothing. */
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

const labelColor: Record<ButtonVariant, ColorName> = {
  primary: 'onAccent',
  secondary: 'text',
  plain: 'text',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'regular',
  icon,
  disabled = false,
  busy = false,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const ink = labelColor[variant];
  const fill = { primary: colors.accent, secondary: colors.surface, plain: 'transparent' }[variant];

  return (
    <PressableScale
      accessibilityLabel={label}
      aria-busy={busy}
      onPress={onPress}
      disabled={disabled || busy}
      style={[
        styles.base,
        size === 'small' ? styles.small : styles.regular,
        { backgroundColor: fill },
        disabled && !busy && styles.disabled,
        style,
      ]}>
      {/* The hidden label keeps the button's width while the spinner shows. */}
      <Animated.View style={[styles.content, fade, { opacity: busy ? 0 : 1 }]}>
        {icon ? <View>{icon}</View> : null}
        <Text variant={size === 'small' ? 'subheadline' : 'headline'} weight="semibold" color={ink}>
          {label}
        </Text>
      </Animated.View>
      {busy ? <ActivityIndicator color={colors[ink]} style={StyleSheet.absoluteFill} /> : null}
    </PressableScale>
  );
}

const fade = { transitionProperty: 'opacity', transitionDuration: durations.fast } as const;

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  regular: { minHeight: 52, paddingHorizontal: space.xl, borderRadius: radii.lg },
  small: { minHeight: 36, paddingHorizontal: space.lg, borderRadius: radii.full },
  disabled: { opacity: 0.4 },
});
