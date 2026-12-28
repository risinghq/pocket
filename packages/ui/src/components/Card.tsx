import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { SeparatedRows } from './SeparatedRows';

/** A large rounded surface that groups what belongs together. */
export function Card({ style, ...props }: ViewProps) {
  const { colors } = useTheme();

  return <View {...props} style={[styles.card, { backgroundColor: colors.card }, style]} />;
}

/** A card of rows with a hairline between them. A child that is null draws no hairline. */
export function FieldGroup({ children }: { children: ReactNode }) {
  return (
    <Card style={styles.group}>
      <SeparatedRows>{children}</SeparatedRows>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.xxl, padding: space.lg },
  group: { paddingVertical: space.xs },
});
