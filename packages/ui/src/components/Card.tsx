import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';

/** A large rounded surface that groups what belongs together. */
export function Card({ style, ...props }: ViewProps) {
  const { colors } = useTheme();

  return <View {...props} style={[styles.card, { backgroundColor: colors.card }, style]} />;
}

/** A card of rows with a hairline between them. A child that is null draws no hairline. */
export function FieldGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const rows = Children.toArray(children);

  return (
    <Card style={styles.group}>
      {rows.map((row, index) => (
        <Fragment key={isValidElement(row) ? row.key : String(row)}>
          {index > 0 ? (
            <View style={[styles.hairline, { backgroundColor: colors.border }]} />
          ) : null}
          {row}
        </Fragment>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.xxl, padding: space.lg },
  group: { paddingVertical: space.xs },
  hairline: { height: 1 },
});
