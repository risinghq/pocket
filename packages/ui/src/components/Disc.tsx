import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radii } from '../theme/layout';

export type DiscProps = {
  size: number;
  /** Its fill. Leave it out for a disc that only keeps its place. */
  color?: string;
  children?: ReactNode;
};

/** A round mark behind a day's number, or a dot on its own. Its fill can come and go. */
export function Disc({ size, color, children }: DiscProps) {
  return (
    // A new view for each fill: Android draws a square when a clear one gains a color.
    <View
      key={color ?? 'clear'}
      style={[styles.disc, { width: size, height: size, backgroundColor: color }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.full },
});
