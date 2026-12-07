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
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useInstanceSegmenter, useSemanticSegmenter } from 'react-native-executorch';
import type { ImageBuffer } from 'react-native-executorch/cv';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { measure, type Timing } from './benchmark';
import {
  candidates,
  type Candidate,
  type CandidateId,
  type InstanceCandidate,
  type SemanticCandidate,
} from './candidates';
import { composeInstances, pickPhoto, toBuffer, toImage } from './image';

const BENCH = { warmup: 1, runs: 10 };
const VIEW_HEIGHT = 360;

/** What the screen needs from a model, whatever its kind. */
type Engine = {
  readonly status: string;
  readonly ready: boolean;
  /** Runs the model and returns the mask layer to draw over the photo. */
  readonly infer: ((buffer: ImageBuffer) => Promise<SkImage | undefined>) | undefined;
};

type SessionProps<C> = { candidate: C; children: (engine: Engine) => ReactNode };

function statusOf(error: Error | null | undefined, ready: boolean, progress: number) {
  if (error) return `Error: ${error.message}`;
  return ready ? 'Modelo listo' : `Descargando modelo ${Math.round(progress)} %`;
}

function SemanticSession({ candidate, children }: SessionProps<SemanticCandidate>) {
  const segmenter = useSemanticSegmenter(candidate.model);
  const segment = segmenter.segment;
  return children({
    status: statusOf(segmenter.error, segmenter.isReady, segmenter.downloadProgress),
    ready: segmenter.isReady,
    infer: segment
      ? async (buffer) => {
          const result = await segment(buffer);
          return toImage(result.buffer) ?? undefined;
        }
      : undefined,
  });
}

function InstanceSession({ candidate, children }: SessionProps<InstanceCandidate>) {
  const segmenter = useInstanceSegmenter(candidate.model);
  const segmentInstances = segmenter.segmentInstances;
  return children({
    status: statusOf(segmenter.error, segmenter.isReady, segmenter.downloadProgress),
    ready: segmenter.isReady,
    infer: segmentInstances
      ? async (buffer) => {
          const found = await segmentInstances(buffer);
          return composeInstances(buffer.width, buffer.height, found);
        }
      : undefined,
  });
}

function Session({ candidate, children }: SessionProps<Candidate>) {
  return candidate.kind === 'semantic' ? (
    <SemanticSession candidate={candidate}>{children}</SemanticSession>
  ) : (
    <InstanceSession candidate={candidate}>{children}</InstanceSession>
  );
}

type RunnerProps = { engine: Engine; photo: SkImage | undefined; width: number };

/** Remounts with each model, so a result never outlives the model that made it. */
function Runner({ engine, photo, width }: RunnerProps) {
  const [overlay, setOverlay] = useState<SkImage>();
  const [timing, setTiming] = useState<Timing>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const infer = engine.infer;
  const ready = engine.ready && !!infer && !busy && !!photo;

  async function run(bench: boolean) {
    if (!photo || !infer) return;
    const buffer = toBuffer(photo);
    setBusy(true);
    setError(undefined);
    try {
      setOverlay(await infer(buffer));
      if (bench) setTiming(await measure(() => infer(buffer), BENCH));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Text color="textMuted">{engine.status}</Text>
      <View style={{ height: VIEW_HEIGHT, borderRadius: 16, overflow: 'hidden' }}>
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
        <Button label="Segmentar" disabled={!ready} onPress={() => void run(false)} />
        <Button
          label="Medir 10 veces"
          variant="secondary"
          disabled={!ready}
          onPress={() => void run(true)}
        />
      </View>
      {timing ? (
        <Text tabular>
          {`mediana ${timing.median.toFixed(0)} ms · p90 ${timing.p90.toFixed(0)} ms · mín ${timing.min.toFixed(0)} ms · máx ${timing.max.toFixed(0)} ms (${timing.runs} corridas)`}
        </Text>
      ) : null}
      {error ? <Text color="danger">{error}</Text> : null}
    </>
  );
}

function Screen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState<CandidateId>('lraspp');
  const candidate = candidates.find((c) => c.id === id)!;
  const [photo, setPhoto] = useState<SkImage>();
  const [shot, setShot] = useState(0);
  const [width, setWidth] = useState(0);

  async function pick(source: 'library' | 'camera') {
    const next = await pickPhoto(source);
    if (!next) return;
    setPhoto(next);
    setShot((count) => count + 1);
  }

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
        onChange={setId}
      />
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: space.lg }}>
        <Session key={id} candidate={candidate}>
          {(engine) => <Runner key={shot} {...{ engine, photo, width }} />}
        </Session>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Galería" variant="secondary" onPress={() => void pick('library')} />
        <Button label="Cámara" variant="secondary" onPress={() => void pick('camera')} />
      </View>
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
