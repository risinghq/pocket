import { useTheme, withAlpha } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

/** Fades the content that scrolls under the status bar or the floating bar into the page. */
export function EdgeFade({ edge, height }: { edge: 'top' | 'bottom'; height: number }) {
  const { colors } = useTheme();
  const page = colors.background;
  const direction = edge === 'top' ? 'to bottom' : 'to top';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.fade,
        {
          [edge]: 0,
          height,
          backgroundImage: `linear-gradient(${direction}, ${withAlpha(page, 0.95)} 40%, ${withAlpha(page, 0)})`,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0 },
});
