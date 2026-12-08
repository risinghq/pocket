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
  describe(rgb: Uint8Array, width: number, height: number, options: string): Promise<string>;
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

/** Packs RGBA or BGRA into the RGB triples the engine reads. */
export function packRgb(buffer: ImageBuffer): Uint8Array {
  const { data, width, height, format } = buffer;
  if (format === 'rgb') return data.slice();

  const red = format === 'bgra' ? 2 : 0;
  const blue = 2 - red;
  const rgb = new Uint8Array(width * height * 3);

  for (let i = 0, o = 0; o < rgb.length; i += 4, o += 3) {
    rgb[o] = data[i + red]!;
    rgb[o + 1] = data[i + 1]!;
    rgb[o + 2] = data[i + blue]!;
  }

  return rgb;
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
  const json = await native!.describe(packRgb(buffer), buffer.width, buffer.height, OPTIONS);
  return parseFound(json);
}
