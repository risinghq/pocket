import {
  Button,
  fontAssets,
  SegmentedControl,
  Text,
  ThemeProvider,
  space,
  useTheme,
} from '@rising/ui';
import { Canvas, Image as SkiaImage, type SkImage } from '@shopify/react-native-skia';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSemanticSegmenter } from 'react-native-executorch';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { measure, type Timing } from './benchmark';
import { candidates, type CandidateId } from './candidates';
import { pickPhoto, toBuffer, toImage } from './image';

const BENCH = { warmup: 1, runs: 10 };
const VIEW_HEIGHT = 360;

function Screen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState<CandidateId>('lraspp');
  const candidate = candidates.find((c) => c.id === id)!;
  const segmenter = useSemanticSegmenter(candidate.model);

  const [photo, setPhoto] = useState<SkImage>();
  const [overlay, setOverlay] = useState<SkImage>();
  const [timing, setTiming] = useState<Timing>();
  const [width, setWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  function choose(next: CandidateId) {
    setId(next);
    setOverlay(undefined);
    setTiming(undefined);
  }

  const ready = segmenter.isReady && !!segmenter.segment && !busy;

  async function pick(source: 'library' | 'camera') {
    const next = await pickPhoto(source);
    if (!next) return;
    setPhoto(next);
    setOverlay(undefined);
    setTiming(undefined);
  }

  async function run(bench: boolean) {
    if (!photo || !segmenter.segment) return;
    const buffer = toBuffer(photo);
    const segment = segmenter.segment;
    setBusy(true);
    setError(undefined);
    try {
      const result = await segment(buffer);
      setOverlay(toImage(result.buffer) ?? undefined);
      if (bench) setTiming(await measure(() => segment(buffer), BENCH));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  const status = segmenter.error
    ? `Error: ${segmenter.error.message}`
    : segmenter.isReady
      ? 'Modelo listo'
      : `Descargando modelo ${Math.round(segmenter.downloadProgress)} %`;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={{
        padding: space.lg,
        paddingTop: insets.top + space.lg,
        gap: space.lg,
      }}>
      <Text variant="title">Segmentación sin conexión</Text>
      <SegmentedControl
        label="Modelo"
        segments={candidates.map((c) => ({ value: c.id, label: c.label }))}
        value={id}
        onChange={choose}
      />
      <Text color="textMuted">{status}</Text>

      <View
        style={{ height: VIEW_HEIGHT, borderRadius: 16, overflow: 'hidden' }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Canvas style={{ flex: 1 }}>
          {photo ? (
            <SkiaImage image={photo} fit="contain" x={0} y={0} width={width} height={VIEW_HEIGHT} />
          ) : null}
          {overlay ? (
            <SkiaImage
              image={overlay}
              fit="contain"
              x={0}
              y={0}
              width={width}
              height={VIEW_HEIGHT}
              opacity={0.65}
            />
          ) : null}
        </Canvas>
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Galería" variant="secondary" onPress={() => void pick('library')} />
        <Button label="Cámara" variant="secondary" onPress={() => void pick('camera')} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Segmentar" disabled={!ready || !photo} onPress={() => void run(false)} />
        <Button
          label="Medir 10 veces"
          variant="secondary"
          disabled={!ready || !photo}
          onPress={() => void run(true)}
        />
      </View>

      {timing ? (
        <Text tabular>
          {`mediana ${timing.median.toFixed(0)} ms · p90 ${timing.p90.toFixed(0)} ms · mín ${timing.min.toFixed(0)} ms · máx ${timing.max.toFixed(0)} ms (${timing.runs} corridas)`}
        </Text>
      ) : null}
      {error ? <Text color="danger">{error}</Text> : null}
    </ScrollView>
  );
}

export function App() {
  const [fontsLoaded] = useFonts(fontAssets);
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="auto" />
        <Screen />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
