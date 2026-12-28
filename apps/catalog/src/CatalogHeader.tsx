import { SegmentedControl, space, Text, type ColorScheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

export type LookName = 'quiet' | 'soft';

export type CatalogHeaderProps = {
  title: string;
  scheme: ColorScheme;
  onScheme: (scheme: ColorScheme) => void;
  look: LookName;
  onLook: (look: LookName) => void;
};

/** The page's title and the two switches that redraw every part: its scheme and its look. */
export function CatalogHeader({ title, scheme, onScheme, look, onLook }: CatalogHeaderProps) {
  return (
    <View style={styles.header}>
      <Text variant="largeTitle" weight="bold">
        {title}
      </Text>
      <SegmentedControl
        label="Aspecto"
        segments={[
          { value: 'quiet', label: 'Sobrio' },
          { value: 'soft', label: 'Suave' },
        ]}
        value={look}
        onChange={onLook}
      />
      <SegmentedControl
        label="Tema"
        segments={[
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Oscuro' },
        ]}
        value={scheme}
        onChange={onScheme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.md },
});
