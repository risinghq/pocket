import { Text } from '@rising/ui';
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { Directory, File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { candidates, type Candidate } from './candidates';
import { loadFixtures, type Fixture } from './fixtures';
import { toBuffer } from './image';
import { Session, type Engine } from './session';

/** The logcat prefix scripts/device.sh greps for. One JSON object follows it. */
export const CHECK_TAG = 'SEGMENT_CHECK';

const FILES = 'file:///storage/emulated/0/Android/data/com.risinghq.segment/files';
const PHOTOS = new Directory(`${FILES}/photos`);
const OUT = new Directory(`${FILES}/out`);

function log(entry: Record<string, unknown>) {
  console.log(`${CHECK_TAG} ${JSON.stringify(entry)}`);
}

export type CheckRequest = { model: string; photo: string };

/** Reads `segment://check?model=lraspp&photo=cats`. Either value may be `all`. */
export function parseCheck(url: string): CheckRequest | undefined {
  const match = /^segment:\/\/check(?:\?(.*))?$/.exec(url);
  if (!match) return undefined;
  const query = new Map(
    (match[1] ?? '').split('&').map((pair) => pair.split('=') as [string, string])
  );
  return { model: query.get('model') ?? 'all', photo: query.get('photo') ?? 'all' };
}

/** The bundled fixtures plus every image pushed to the phone's photos folder. */
async function loadPhotos(wanted: string): Promise<Fixture[]> {
  const bundled = await loadFixtures();
  const pushed: Fixture[] = [];
  if (PHOTOS.exists) {
    for (const entry of PHOTOS.list()) {
      if (!(entry instanceof File)) continue;
      // oxlint-disable-next-line no-await-in-loop
      const data = Skia.Data.fromBytes(await entry.bytes());
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (image) pushed.push({ name: entry.name.replace(/\.[^.]+$/, ''), image });
    }
  }
  const all = [...bundled, ...pushed];
  return wanted === 'all' ? all : all.filter((photo) => photo.name === wanted);
}

/** The photo with the model's mask drawn over it, encoded as PNG. */
function composite(photo: SkImage, mask: SkImage): Uint8Array | undefined {
  const surface = Skia.Surface.MakeOffscreen(photo.width(), photo.height());
  if (!surface) return undefined;
  const canvas = surface.getCanvas();
  canvas.drawImage(photo, 0, 0);
  const paint = Skia.Paint();
  paint.setAlphaf(0.65);
  canvas.drawImageRect(
    mask,
    Skia.XYWHRect(0, 0, mask.width(), mask.height()),
    Skia.XYWHRect(0, 0, photo.width(), photo.height()),
    paint
  );
  surface.flush();
  const snapshot = surface.makeImageSnapshot();
  const bytes = snapshot.encodeToBytes();
  snapshot.dispose();
  surface.dispose();
  return bytes;
}

type StepProps = {
  candidate: Candidate;
  engine: Engine;
  photos: readonly Fixture[];
  onDone: () => void;
};

/** Runs one model over every photo, saving each result as out/<model>-<photo>.png. */
function Step({ candidate, engine, photos, onDone }: StepProps) {
  const started = useRef(false);
  const infer = engine.infer;

  useEffect(() => {
    if (started.current || !engine.ready || !infer) return;
    started.current = true;
    void (async () => {
      try {
        OUT.create({ intermediates: true, idempotent: true });
      } catch (cause) {
        log({ model: candidate.id, error: `out folder: ${String(cause)}` });
        onDone();
        return;
      }
      for (const photo of photos) {
        try {
          // oxlint-disable-next-line no-await-in-loop
          const mask = await infer(toBuffer(photo.image));
          const png = mask ? composite(photo.image, mask) : undefined;
          if (!png) throw new Error('El modelo no devolvió una máscara.');
          const file = new File(OUT, `${candidate.id}-${photo.name}.png`);
          file.create({ overwrite: true });
          // oxlint-disable-next-line no-await-in-loop
          await file.write(png);
          log({ model: candidate.id, photo: photo.name, file: file.name });
        } catch (cause) {
          log({
            model: candidate.id,
            photo: photo.name,
            error: cause instanceof Error ? cause.message : String(cause),
          });
        }
      }
      onDone();
    })();
  }, [engine.ready, infer, candidate, photos, onDone]);

  return <Text>{`${candidate.label}: ${engine.status}`}</Text>;
}

/** Saves each requested model's mask over each requested photo, for viewing off the phone. */
export function Check({ request }: { request: CheckRequest }) {
  const models = candidates.filter((c) => request.model === 'all' || c.id === request.model);
  const [photos, setPhotos] = useState<Fixture[]>();
  const [index, setIndex] = useState(0);
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    loadPhotos(request.photo).then(setPhotos, (cause: unknown) => {
      const message = cause instanceof Error ? cause.message : String(cause);
      log({ error: message });
      setFailure(message);
    });
  }, [request.photo]);

  useEffect(() => {
    if (photos && index >= models.length) log({ done: true });
  }, [photos, index, models.length]);

  if (failure) return <Text color="danger">{failure}</Text>;
  if (!photos) return <Text color="textMuted">Cargando fotos…</Text>;
  const candidate = models[index];
  if (!candidate) return <Text>{`Listo: ${models.length} modelos, ${photos.length} fotos`}</Text>;

  return (
    <Session key={candidate.id} candidate={candidate}>
      {(engine) => (
        <Step
          candidate={candidate}
          engine={engine}
          photos={photos}
          onDone={() => setIndex((now) => now + 1)}
        />
      )}
    </Session>
  );
}
