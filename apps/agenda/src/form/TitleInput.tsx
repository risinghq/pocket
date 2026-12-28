import { space, useTheme } from '@rising/ui';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput } from 'react-native';

export type TitleInputProps = {
  ref: Ref<ComponentRef<typeof TextInput>>;
  placeholder: string;
  value: string;
  onChange: (title: string) => void;
};

/** The title of an event, in the large type of a page's heading. */
export function TitleInput({ ref, placeholder, value, onChange }: TitleInputProps) {
  const { colors, textStyle } = useTheme();

  // With a line height, Android draws a multiline placeholder over the top edge.
  const { lineHeight: _, ...text } = textStyle('largeTitle', 'medium');

  return (
    <TextInput
      ref={ref}
      accessibilityLabel="Título"
      placeholder={placeholder}
      placeholderTextColor={colors.textFaint}
      selectionColor={colors.accent}
      value={value}
      onChangeText={onChange}
      multiline
      submitBehavior="blurAndSubmit"
      returnKeyType="done"
      style={[styles.title, text, { color: colors.text }]}
    />
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: space.sm, paddingVertical: space.xs, includeFontPadding: false },
});
