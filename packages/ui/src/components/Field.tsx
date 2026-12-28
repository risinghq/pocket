import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { space } from '../theme/layout';
import { durations } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { Expand } from './Expand';
import type { IconName } from './iconName';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type FieldProps = { label: string; children: ReactNode };

/** A caption over one control, for choices a row cannot hold. */
export function Field({ label, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text variant="subheadline" weight="semibold" color="textMuted">
        {label}
      </Text>
      {children}
    </View>
  );
}

export type FieldRowProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  /** Draws the title as a prompt, for a field with no value. */
  empty?: boolean;
  /** A control at the end of the row, such as a Toggle. Replaces the chevron. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Whether `children`, the field's choices, show under the row. */
  expanded?: boolean;
  children?: ReactNode;
};

/** One field of a form: an icon, its value, and choices that open under it. */
export function FieldRow({
  icon,
  title,
  subtitle,
  empty = false,
  trailing,
  onPress,
  expanded = false,
  children,
}: FieldRowProps) {
  const { colors } = useTheme();

  const content = (
    <>
      <Ionicons name={icon} size={ICON} color={colors.icon} />
      <View style={styles.text}>
        <Text variant="callout" weight="medium" color={empty ? 'textMuted' : 'text'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (onPress ? (
          <Animated.View style={[turn, { transform: [{ rotate: expanded ? '180deg' : '0deg' }] }]}>
            <Ionicons name="chevron-down" size={18} color={colors.iconMuted} />
          </Animated.View>
        ) : null)}
    </>
  );

  return (
    <View>
      {onPress ? (
        <PressableScale
          accessibilityLabel={title}
          aria-expanded={expanded}
          onPress={onPress}
          scaleTo={0.98}
          style={styles.row}>
          {content}
        </PressableScale>
      ) : (
        <View style={styles.row}>{content}</View>
      )}
      <Expand open={expanded} style={styles.choices}>
        {children}
      </Expand>
    </View>
  );
}

export type FieldInputProps = Omit<TextInputProps, 'style'> & {
  icon: IconName;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/** A form row the person types into. The placeholder names the field. */
export function FieldInput({ icon, placeholder, multiline, ...props }: FieldInputProps) {
  const { colors, textStyle } = useTheme();
  const { lineHeight: _, ...text } = textStyle('callout', 'medium');

  return (
    <View style={[styles.row, multiline && styles.multiline]}>
      <Ionicons name={icon} size={ICON} color={colors.icon} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.accent}
        multiline={multiline}
        {...props}
        style={[styles.input, text, { color: colors.text }]}
      />
    </View>
  );
}

const ICON = 22;

const turn = { transitionProperty: 'transform', transitionDuration: durations.base } as const;

const styles = StyleSheet.create({
  field: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 },
  multiline: { paddingVertical: space.sm },
  text: { flex: 1, gap: 1, paddingVertical: space.sm },
  input: { flex: 1, padding: 0, minHeight: 40 },
  choices: { paddingBottom: space.lg, gap: space.md },
});
