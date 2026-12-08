import { SegmentedControl, Text, space } from '@rising/ui';
import { Canvas, Group, Image as SkiaImage, type SkImage } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { ImageBuffer } from 'react-native-executorch/cv';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useFrameOutput,
  type Frame,
} from 'react-native-vision-camera';
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';
import { candidates } from './candidates';
import { loadPhotos } from './Check';
import { sensorFrame, toImage } from './image';
import { Session, type Engine } from './session';

const TARGET = { width: 640, height: 480 };
const OVERLAY_OPACITY = 0.65;

/** FastSAM names nothing and over-splits, so only the semantic models and RF-DETR go live. */
const liveCandidates = candidates.filter((c) => c.id !== 'fastsam');

type Layout = { format: ImageBuffer['format']; bytesPerPixel: number } | undefined;

/** Maps the camera's pixel format to the layout the models read. Runs on the frame thread. */
function layoutOf(pixelFormat: Frame['pixelFormat']): Layout {
  'worklet';
  if (pixelFormat === 'rgb-rgba-8-bit') return { format: 'rgba', bytesPerPixel: 4 };
  if (pixelFormat === 'rgb-bgra-8-bit') return { format: 'bgra', bytesPerPixel: 4 };
  if (pixelFormat === 'rgb-rgb-8-bit') return { format: 'rgb', bytesPerPixel: 3 };
  return undefined;
}

type Result = { mask: ImageBuffer; input: ImageBuffer; ms: number } | { error: string };

type PreviewProps = { engine: Engine; replay: SkImage | undefined };

function LivePreview({ engine, replay }: PreviewProps) {
  const device = useCameraDevice('back');
  const [overlay, setOverlay] = useState<SkImage>();
  const [stats, setStats] = useState('');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const lastAt = useRef(0);
  const previous = useRef<SkImage | undefined>(undefined);
  const [input, setInput] = useState<SkImage>();
  const previousInput = useRef<SkImage | undefined>(undefined);
  const live = engine.live;
  const infer = engine.infer;
  // Set while an instance model works, so the frame thread sends it no more frames.
  const [busy] = useState(() => createSynchronizable(false));

  const onPhoto = useCallback(
    async (frame: Omit<ImageBuffer, 'layout'>) => {
      if (!infer) return;
      try {
        const buffer: ImageBuffer = { ...frame, layout: 'hwc' };
        const started = Date.now();
        const image = await infer(buffer);
        const ms = Date.now() - started;
        const seen = toImage(buffer);
        if (image) {
          previous.current?.dispose();
          previous.current = image;
          setOverlay(image);
        }
        previousInput.current?.dispose();
        previousInput.current = seen ?? undefined;
        setInput(seen ?? undefined);
        setStats(`${ms} ms por cuadro`);
      } catch (cause) {
        setStats(cause instanceof Error ? cause.message : String(cause));
      } finally {
        busy.setBlocking(false);
      }
    },
    [infer, busy]
  );

  const onResult = useCallback((result: Result) => {
    if ('error' in result) {
      setStats(result.error);
      return;
    }
    const image = toImage(result.mask);
    if (!image) return;
    previous.current?.dispose();
    previous.current = image;
    setOverlay(image);
    const seen = toImage(result.input);
    previousInput.current?.dispose();
    previousInput.current = seen ?? undefined;
    setInput(seen ?? undefined);
    const now = performance.now();
    const interval = now - lastAt.current;
    lastAt.current = now;
    setStats(`${result.ms.toFixed(0)} ms por cuadro · ${(1000 / interval).toFixed(1)} cuadros/s`);
  }, []);

  const onFrame = useCallback(
    (frame: Frame) => {
      'worklet';
      try {
        if (!live && (!infer || busy.getBlocking())) return;
        const layout = layoutOf(frame.pixelFormat);
        const raw = new Uint8Array(frame.getPixelBuffer());
        const { width, height } = frame;
        const row = layout ? width * layout.bytesPerPixel : 0;
        const stride = height > 0 ? raw.length / height : 0;
        if (!layout || !Number.isInteger(stride) || stride < row) {
          scheduleOnRN(onResult, {
            error: `Formato de cuadro no admitido: ${frame.pixelFormat} ${width}x${height} (${raw.length} bytes)`,
          });
          return;
        }
        let data = raw;
        if (stride > row) {
          data = new Uint8Array(row * height);
          for (let y = 0; y < height; y++) {
            data.set(raw.subarray(y * stride, y * stride + row), y * row);
          }
        }
        if (!live) {
          busy.setBlocking(true);
          scheduleOnRN(onPhoto, { data: data.slice(), width, height, format: layout.format });
          return;
        }
        const started = Date.now();
        const mask = live({ data, width, height, format: layout.format, layout: 'hwc' });
        const ms = Date.now() - started;
        const seen = {
          data: data.slice(),
          width,
          height,
          format: layout.format,
          layout: 'hwc',
        } as const;
        scheduleOnRN(onResult, { mask, input: seen, ms });
      } finally {
        frame.dispose();
      }
    },
    [live, infer, busy, onPhoto, onResult]
  );

  const frameOutput = useFrameOutput({
    targetResolution: TARGET,
    pixelFormat: 'rgb',
    enablePhysicalBufferRotation: true,
    onFrame,
  });

  // A replayed scene stands in for the camera: the same buffers reach the same code.
  const sensor = useMemo(
    () => (replay ? sensorFrame(replay, TARGET.width, TARGET.height) : undefined),
    [replay]
  );
  useEffect(() => {
    if (!sensor || !infer) return;
    const timer = setInterval(() => {
      if (busy.getBlocking()) return;
      busy.setBlocking(true);
      const { data, width, height, format } = sensor;
      void onPhoto({ data: data.slice(), width, height, format });
    }, 100);
    return () => clearInterval(timer);
  }, [sensor, infer, busy, onPhoto]);

  if (!device && !replay) return <Text color="danger">No hay cámara trasera.</Text>;
  const height = size.width * (TARGET.width / TARGET.height);
  return (
    <>
      <View
        onLayout={(e) => setSize(e.nativeEvent.layout)}
        style={{ height, borderRadius: 16, overflow: 'hidden' }}>
        {replay ? (
          <Canvas style={{ position: 'absolute', width: size.width, height }}>
            <SkiaImage image={replay} fit="fill" x={0} y={0} width={size.width} height={height} />
          </Canvas>
        ) : device ? (
          <Camera
            style={{ position: 'absolute', width: size.width, height }}
            device={device}
            isActive
            outputs={[frameOutput]}
            resizeMode="cover"
          />
        ) : null}
        <Canvas style={{ position: 'absolute', width: size.width, height }}>
          {overlay ? (
            // A landscape frame is in sensor orientation. The preview is portrait,
            // a quarter turn clockwise, so the mask turns with it. A portrait frame
            // already matches the preview.
            overlay.width() > overlay.height() ? (
              <Group
                origin={{ x: size.width / 2, y: height / 2 }}
                transform={[{ rotate: Math.PI / 2 }]}>
                <SkiaImage
                  image={overlay}
                  fit="fill"
                  x={(size.width - height) / 2}
                  y={(height - size.width) / 2}
                  width={height}
                  height={size.width}
                  opacity={OVERLAY_OPACITY}
                />
              </Group>
            ) : (
              <SkiaImage
                image={overlay}
                fit="fill"
                x={0}
                y={0}
                width={size.width}
                height={height}
                opacity={OVERLAY_OPACITY}
              />
            )
          ) : null}
        </Canvas>
      </View>
      <Canvas style={{ width: 120, height: 160 }}>
        {input ? (
          <SkiaImage image={input} fit="contain" x={0} y={0} width={120} height={160} />
        ) : null}
      </Canvas>
      <Text tabular color="textMuted">
        {engine.ready ? stats || 'Esperando el primer cuadro…' : engine.status}
      </Text>
    </>
  );
}

/** Live segmentation of the camera feed. Semantic models run per frame, RF-DETR as fast as it can. */
export function Live({ replay }: { replay?: string }) {
  const permission = useCameraPermission();
  const [scene, setScene] = useState<SkImage>();
  useEffect(() => {
    if (!replay) return;
    void loadPhotos(replay).then((found) => setScene(found[0]?.image));
  }, [replay]);
  const [id, setId] = useState<(typeof liveCandidates)[number]['id']>(liveCandidates[0]!.id);
  const candidate = liveCandidates.find((c) => c.id === id)!;

  if (!replay && !permission.hasPermission) {
    return (
      <Text color="textMuted" onPress={() => void permission.requestPermission()}>
        Toca aquí para permitir el uso de la cámara.
      </Text>
    );
  }

  return (
    <View style={{ gap: space.lg }}>
      <SegmentedControl
        label="Modelo"
        segments={liveCandidates.map((c) => ({ value: c.id, label: c.label }))}
        value={id}
        onChange={setId}
      />
      <Session key={id} candidate={candidate}>
        {(engine) => <LivePreview engine={engine} replay={scene} />}
      </Session>
    </View>
  );
}
