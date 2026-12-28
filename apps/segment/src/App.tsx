import { Button, SegmentedControl, Text, ThemeProvider, space, useTheme } from '@rising/ui';
import { quietFontAssets } from '@rising/ui/quiet';
import { Canvas, Image as SkiaImage, type SkImage } from '@shopify/react-native-skia';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BenchAll } from './BenchAll';
import { Check, parseCheck, type CheckRequest } from './Check';
import { Live } from './Live';
import { measure, type Timing } from './benchmark';
import { candidates, type CandidateId } from './candidates';
import { pickPhoto, toBuffer } from './image';
import { Session, type Engine } from './session';

const BENCH = { warmup: 1, runs: 10 };
const VIEW_HEIGHT = 360;

/** `segment://bench` starts the all-model benchmark, which scripts/device.sh uses. */
const BENCH_URL = 'segment://bench';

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
  const [benchAll, setBenchAll] = useState(false);
  const [live, setLive] = useState(false);
  /** Name of a photo that stands in for the camera, set by `segment://live?replay=NAME`. */
  const [replay, setReplay] = useState<string>();
  const [check, setCheck] = useState<CheckRequest>();

  useEffect(() => {
    function open(url: string | null | undefined) {
      if (!url) return;
      if (url === BENCH_URL) setBenchAll(true);
      const replayed = /^segment:\/\/live\?replay=([\w-]+)$/.exec(url);
      if (replayed) {
        setReplay(replayed[1]);
        setLive(true);
      }
      const request = parseCheck(url);
      if (request) setCheck(request);
    }
    void Linking.getInitialURL().then(open);
    const subscription = Linking.addEventListener('url', ({ url }) => open(url));
    return () => subscription.remove();
  }, []);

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
      {check ? (
        <Check key={`${check.model}/${check.photo}`} request={check} />
      ) : benchAll ? (
        <BenchAll />
      ) : live ? (
        <>
          <Live replay={replay} />
          <Button
            label="Volver"
            variant="secondary"
            onPress={() => {
              setLive(false);
              setReplay(undefined);
            }}
          />
        </>
      ) : (
        <>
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
          <Button label="Cámara en vivo" onPress={() => setLive(true)} />
          <Button
            label="Medir todos los modelos"
            variant="secondary"
            onPress={() => setBenchAll(true)}
          />
        </>
      )}
    </ScrollView>
  );
}

export function App() {
  const [fontsLoaded] = useFonts(quietFontAssets);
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
