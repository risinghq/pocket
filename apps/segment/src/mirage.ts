import { File, Paths } from 'expo-file-system';
import { requireNativeModule } from 'expo';
import type { ImageBuffer } from 'react-native-executorch/cv';

const WEIGHTS_URL = 'https://huggingface.co/Cactus-Compute/mirage/resolve/main/mirage.cact';
const WEIGHTS_BYTES = 21_611_043;
const WEIGHTS_SHA256 = '4249a0f7515272ff76b9414bec17d7e7daf84b15b66c7fb4f17fce1e66f9f237';

const OPTIONS = JSON.stringify({
  sections: ['objects'],
  fields: ['bbox', 'mask', 'score'],
  max_objects: 12,
});

type Native = {
  load(path: string, sha256: string): Promise<string>;
  describe(
    frame: Uint8Array,
    width: number,
    height: number,
    stride: number,
    blueFirst: boolean,
    options: string
  ): Promise<string>;
};

/** One object Mirage named. Coordinates are fractions of the frame, 0 to 1. */
export type Found = {
  readonly name: string;
  readonly score: number;
  readonly box: readonly [number, number, number, number];
  readonly polygon: readonly (readonly [number, number])[];
};

let native: Native | undefined;
let loading: Promise<void> | undefined;

/** Downloads the weights once and loads them into the engine. Later calls share the first. */
export function loadMirage(onProgress?: (percent: number) => void): Promise<void> {
  loading ??= (async () => {
    native = requireNativeModule<Native>('SegmentMirage');

    const file = new File(Paths.document, 'mirage.cact');
    if (!file.exists || file.size !== WEIGHTS_BYTES) {
      onProgress?.(0);
      await File.downloadFileAsync(WEIGHTS_URL, file, { idempotent: true });
    }
    onProgress?.(100);

    await native.load(file.uri.replace(/^file:\/\//, ''), WEIGHTS_SHA256);
  })().catch((cause) => {
    loading = undefined;
    throw cause;
  });

  return loading;
}

type Raw = { objects?: { name: string; score: number; bbox: number[]; mask?: number[] }[] };

/** Parses the engine's JSON. Its 0 to 1000 coordinates become 0 to 1. */
export function parseFound(json: string): Found[] {
  const raw = JSON.parse(json) as Raw;
  return (raw.objects ?? []).map((o) => {
    const mask = o.mask ?? [];
    const polygon: [number, number][] = [];

    for (let i = 0; i + 1 < mask.length; i += 2) {
      polygon.push([mask[i]! / 1000, mask[i + 1]! / 1000]);
    }

    const [x1, y1, x2, y2] = o.bbox.map((v) => v / 1000);

    return { name: o.name, score: o.score, box: [x1!, y1!, x2!, y2!], polygon };
  });
}

export async function describe(buffer: ImageBuffer): Promise<Found[]> {
  await loadMirage();
  const { data, width, height, format } = buffer;
  const stride = format === 'rgb' ? 3 : 4;
  const json = await native!.describe(data, width, height, stride, format === 'bgra', OPTIONS);
  return parseFound(json);
}
