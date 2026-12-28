import { StyleSheet, View } from 'react-native';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeProvider';

export type EdgeFadeProps = { edge: 'top' | 'bottom'; height: number };

/** Fades the content that scrolls under the status bar or a floating bar into the page. */
export function EdgeFade({ edge, height }: EdgeFadeProps) {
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
