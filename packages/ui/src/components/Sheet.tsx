import { StyleSheet, View } from 'react-native';
import { space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { RoundButton } from './RoundButton';
import { SheetFrame, type SheetFrameProps } from './SheetFrame';
import { Text } from './Text';

export type SheetProps = SheetFrameProps & {
  title?: string;
  /** Shows a button before the title, for a page that took the place of another in the sheet. */
  onBack?: () => void;
  backLabel?: string;
  /** Space under the content for the home indicator. */
  bottomInset?: number;
};

/** A panel as tall as its content, for a short choice or form. */
export function Sheet({
  title,
  onBack,
  backLabel = 'Volver',
  bottomInset = 0,
  children,
  ...frame
}: SheetProps) {
  const { colors } = useTheme();

  const handle = (
    <View style={styles.handle}>
      <View style={[styles.grabber, { backgroundColor: colors.track }]} />
      {title ? (
        <Text variant="headline" numberOfLines={1} style={[styles.title, onBack && styles.beside]}>
          {title}
        </Text>
      ) : null}
      {onBack ? (
        <RoundButton
          icon="chevron-back"
          label={backLabel}
          fill="none"
          size={backSize}
          onPress={onBack}
          style={styles.back}
        />
      ) : null}
    </View>
  );

  return (
    <SheetFrame
      {...frame}
      handle={handle}
      panelStyle={[styles.panel, { paddingBottom: bottomInset + space.lg }]}>
      {children}
    </SheetFrame>
  );
}

const backSize = 40;

const styles = StyleSheet.create({
  panel: { paddingHorizontal: space.xl, gap: space.md },
  // The handle owns the space over the grabber, so a finger there drags too.
  handle: { paddingTop: space.sm, gap: space.md },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3 },
  title: { textAlign: 'center' },
  // Clear of the button, and of the same room after the title, which keeps it centered.
  beside: { paddingHorizontal: backSize },
  // Centered on the title, whose line starts 25 points down.
  back: { position: 'absolute', left: -space.sm, top: 16 },
});
