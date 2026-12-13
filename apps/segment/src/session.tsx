import type { SkImage } from '@shopify/react-native-skia';
import { useEffect, useState, type ReactNode } from 'react';
import { useInstanceSegmenter, useSemanticSegmenter } from 'react-native-executorch';
import type { ImageBuffer } from 'react-native-executorch/cv';
import type { Candidate, InstanceCandidate, SemanticCandidate } from './candidates';
import { composeFound, composeInstances, toImage } from './image';
import { describe, loadMirage } from './mirage';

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
          return composeInstances(buffer.width, buffer.height, found);
        }
      : undefined,
  });
}

/** Mirage names objects in any scene. It runs in native code, so the weights download here. */
function MirageSession({ children }: { children: (engine: Engine) => ReactNode }) {
  const [state, setState] = useState({ ready: false, status: 'Descargando modelo…' });
  useEffect(() => {
    loadMirage()
      .then(() => setState({ ready: true, status: 'Modelo listo' }))
      .catch((cause: Error) => setState({ ready: false, status: `Error: ${cause.message}` }));
  }, []);
  return children({
    ...state,
    infer: async (buffer) => {
      const found = await describe(buffer);
      return composeFound(buffer.width, buffer.height, found);
    },
  });
}

/** Loads the candidate's model with the hook for its kind and hands the engine to `children`. */
export function Session({ candidate, children }: SessionProps<Candidate>) {
  if (candidate.kind === 'mirage') return <MirageSession>{children}</MirageSession>;
  return candidate.kind === 'semantic' ? (
    <SemanticSession candidate={candidate}>{children}</SemanticSession>
  ) : (
    <InstanceSession candidate={candidate}>{children}</InstanceSession>
  );
}
