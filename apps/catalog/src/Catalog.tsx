import { EdgeFade, space, TabBar, useTheme, useToast, type Tab } from '@rising/ui';
import { useState, type ComponentType } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatalogHeader, type CatalogHeaderProps } from './CatalogHeader';
import { FormsPage } from './forms/FormsPage';
import { MoneyPage } from './money/MoneyPage';
import { MotionPage } from './motion/MotionPage';
import { PartsPage } from './parts/PartsPage';

type PageKey = 'parts' | 'forms' | 'motion' | 'money';

const tabs: Tab<PageKey>[] = [
  { key: 'parts', label: 'Piezas', icon: 'grid-outline', activeIcon: 'grid' },
  { key: 'forms', label: 'Formularios', icon: 'create-outline', activeIcon: 'create' },
  { key: 'motion', label: 'Movimiento', icon: 'play-outline', activeIcon: 'play' },
  { key: 'money', label: 'Dinero', icon: 'wallet-outline', activeIcon: 'wallet' },
];

const pages: Record<PageKey, ComponentType> = {
  parts: PartsPage,
  forms: FormsPage,
  motion: MotionPage,
  money: MoneyPage,
};

/** Every shared component, one page for each kind. */
export function Catalog(header: Omit<CatalogHeaderProps, 'title'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [page, setPage] = useState<PageKey>('parts');

  const Page = pages[page];
  const title = tabs.find((tab) => tab.key === page)?.label ?? '';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.screen}>
        {/* Keyed so each page starts at its top. */}
        <ScrollView
          key={page}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg }]}>
          <CatalogHeader title={title} {...header} />
          <Page />
        </ScrollView>
        <EdgeFade edge="top" height={insets.top + space.md} />
      </View>
      <TabBar
        tabs={tabs}
        active={page}
        onChange={setPage}
        onAdd={() => toast({ text: 'Agregar' })}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    paddingHorizontal: space.lg,
    paddingBottom: space.xxxl,
    gap: space.xxxl,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
});
