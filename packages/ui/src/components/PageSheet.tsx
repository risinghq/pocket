import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { space } from '../theme/layout';
import { EdgeFade } from './EdgeFade';
import { RoundButton } from './RoundButton';
import { SheetFrame, type SheetFrameProps } from './SheetFrame';
import { Text } from './Text';

export type PageSheetProps = SheetFrameProps & {
  title: string;
  /** The button that finishes the task, at the end of the header. */
  action?: ReactNode;
  /** The top safe-area inset. A strip of the screen behind stays visible under it. */
  topInset?: number;
  bottomInset?: number;
};

/** A sheet as tall as the screen for a task of its own. Its header stays while the content scrolls. */
export function PageSheet({
  title,
  action,
  topInset = 0,
  bottomInset = 0,
  closeLabel = 'Cerrar',
  children,
  ...frame
}: PageSheetProps) {
  return (
    <SheetFrame
      {...frame}
      hasCloseButton
      panelStyle={[styles.panel, { marginTop: topInset + space.sm }]}>
      <View style={styles.header}>
        <View style={styles.side}>
          <RoundButton icon="close" label={closeLabel} onPress={frame.onClose} />
        </View>
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        <View style={[styles.side, styles.end]}>{action}</View>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + space.xxl }]}>
        {children}
      </ScrollView>
      <EdgeFade edge="bottom" height={bottomInset + space.xxl} />
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
  },
  // Equal sides keep the title in the middle whatever the action's width.
  side: { flex: 1, alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
  content: { paddingHorizontal: space.md, gap: space.md },
});
