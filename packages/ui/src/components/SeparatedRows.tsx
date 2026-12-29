import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export type SeparatedRowsProps = {
  children: ReactNode;
  /** How far the hairline starts from the leading edge, to line up with the rows' text. */
  inset?: number;
};

/** Rows with a hairline between them. A child that is null draws no hairline. */
export function SeparatedRows({ children, inset = 0 }: SeparatedRowsProps) {
  const { colors } = useTheme();
  const rows = Children.toArray(children);

  // One box, so that the gap of a parent does not part the rows from their hairlines.
  return (
    <View>
      {rows.map((row, index) => (
        <Fragment key={isValidElement(row) ? row.key : String(row)}>
          {index > 0 ? (
            <View style={{ paddingLeft: inset }}>
              <View style={[styles.hairline, { backgroundColor: colors.border }]} />
            </View>
          ) : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hairline: { height: StyleSheet.hairlineWidth },
});
