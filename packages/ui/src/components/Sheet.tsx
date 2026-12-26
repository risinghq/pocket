import { StyleSheet, View } from 'react-native';
import { space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { SheetFrame, type SheetFrameProps } from './SheetFrame';
import { Text } from './Text';

export type SheetProps = SheetFrameProps & {
  title?: string;
  /** Space under the content for the home indicator. */
  bottomInset?: number;
};

/** A panel as tall as its content, for a short choice or form. */
export function Sheet({ title, bottomInset = 0, children, ...frame }: SheetProps) {
  const { colors } = useTheme();

  return (
    <SheetFrame {...frame} panelStyle={[styles.panel, { paddingBottom: bottomInset + space.lg }]}>
      <View style={[styles.grabber, { backgroundColor: colors.track }]} />
      {title ? (
        <Text variant="headline" style={styles.title}>
          {title}
        </Text>
      ) : null}
      {children}
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.md },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3 },
  title: { textAlign: 'center' },
});
