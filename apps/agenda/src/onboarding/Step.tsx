import { Enter, space, Text } from '@rising/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type StepProps = {
  title: string;
  text: string;
  /** The buttons at the bottom, which stay while the rest scrolls. */
  actions: ReactNode;
  children?: ReactNode;
};

/** One step of the welcome, which fills its screen, with what to do next at the bottom. */
export function Step({ title, text, actions, children }: StepProps) {
  const insets = useSafeAreaInsets();

  return (
    <>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xxxl }]}>
        <Enter from="below" style={styles.intro}>
          <Text variant="largeTitle" weight="bold" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" color="textMuted">
            {text}
          </Text>
        </Enter>
        {children}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }]}>{actions}</View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xxl },
  intro: { gap: space.sm },
  actions: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm },
});
