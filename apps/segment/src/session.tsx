import type { SkImage } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { useInstanceSegmenter, useSemanticSegmenter } from 'react-native-executorch';
import type { ImageBuffer } from 'react-native-executorch/cv';
import type { Candidate, InstanceCandidate, SemanticCandidate } from './candidates';
import { composeInstances, toImage } from './image';

/** What the screen needs from a model, whatever its kind. */
export type Engine = {
  readonly status: string;
  readonly ready: boolean;
  /** Runs the model and returns the mask layer to draw over the photo. */
  readonly infer: ((buffer: ImageBuffer) => Promise<SkImage | undefined>) | undefined;
  /** Synchronous, worklet-safe inference for camera frames. Only the semantic models offer it. */
  readonly live?: ((buffer: ImageBuffer) => ImageBuffer) | undefined;
};

type SessionProps<C> = { candidate: C; children: (engine: Engine) => ReactNode };

function statusOf(error: Error | null | undefined, ready: boolean, progress: number) {
  if (error) return `Error: ${error.message}`;
  return ready ? 'Modelo listo' : `Descargando modelo ${Math.round(progress)} %`;
}

function SemanticSession({ candidate, children }: SessionProps<SemanticCandidate>) {
  const segmenter = useSemanticSegmenter(candidate.model);
  const segment = segmenter.segment;
  const segmentWorklet = segmenter.segmentWorklet;
  return children({
    live: segmentWorklet
      ? (buffer) => {
          'worklet';
          return segmentWorklet(buffer).buffer;
        }
      : undefined,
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
          console.log(
            `SEGMENT_LIVE ${buffer.width}x${buffer.height} ${buffer.format} n=${found.length} ` +
              found.map((f) => `${f.mask.width}x${f.mask.height}@${f.box.xmin},${f.box.ymin}`).join(' ')
          );
          const composed = composeInstances(buffer.width, buffer.height, found);
          console.log(
            `SEGMENT_LIVE set=${found.map((f) => f.mask.data.filter(Boolean).length).join(',')} ` +
              `fmt=${found.map((f) => f.mask.format).join(',')} image=${composed ? `${composed.width()}x${composed.height()}` : 'none'}`
          );
          return composed;
        }
      : undefined,
  });
}

/** Loads the candidate's model with the hook for its kind and hands the engine to `children`. */
export function Session({ candidate, children }: SessionProps<Candidate>) {
  return candidate.kind === 'semantic' ? (
    <SemanticSession candidate={candidate}>{children}</SemanticSession>
  ) : (
    <InstanceSession candidate={candidate}>{children}</InstanceSession>
  );
}
