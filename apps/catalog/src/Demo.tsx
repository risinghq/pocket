import { space, Text } from '@rising/ui';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** One titled block of a page. */
export function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.demo}>
      <Text variant="title3" weight="bold">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  demo: { gap: space.md },
});
