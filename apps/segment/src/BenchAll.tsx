import { Text } from '@rising/ui';
import { useEffect, useRef, useState } from 'react';
import { measure } from './benchmark';
import { candidates, type Candidate } from './candidates';
import { loadFixtures, type Fixture } from './fixtures';
import { toBuffer } from './image';
import { Session, type Engine } from './session';

const PASSES = { warmup: 1, runs: 5 };

/** The logcat prefix scripts/device.sh greps for. One JSON object follows it. */
export const LOG_TAG = 'SEGMENT_BENCH';

function log(entry: Record<string, unknown>) {
  console.log(`${LOG_TAG} ${JSON.stringify(entry)}`);
}

type StepProps = {
  candidate: Candidate;
  engine: Engine;
  fixtures: readonly Fixture[];
  startedAt: number;
  onDone: () => void;
};

/** Times one model on every fixture once it is ready, logs each result, then asks for the next. */
function Step({ candidate, engine, fixtures, startedAt, onDone }: StepProps) {
  const started = useRef(false);
  const infer = engine.infer;

  useEffect(() => {
    if (started.current || !engine.ready || !infer) return;
    started.current = true;
    const loadedMs = Date.now() - startedAt;
    void (async () => {
      try {
        for (const fixture of fixtures) {
          const buffer = toBuffer(fixture.image);
          // oxlint-disable-next-line no-await-in-loop
          const timing = await measure(() => infer(buffer), PASSES);
          log({
            model: candidate.id,
            kind: candidate.kind,
            image: fixture.name,
            loadedMs,
            ...timing,
          });
        }
      } catch (cause) {
        log({ model: candidate.id, error: cause instanceof Error ? cause.message : String(cause) });
      }
      onDone();
    })();
  }, [engine.ready, infer, candidate, fixtures, startedAt, onDone]);

  return <Text tabular>{`${candidate.label}: ${engine.status}`}</Text>;
}

/** Runs every candidate over the fixed photos, one after another, logging as it goes. */
export function BenchAll() {
  const [fixtures, setFixtures] = useState<Fixture[]>();
  const [{ index, startedAt }, setProgress] = useState(() => ({ index: 0, startedAt: Date.now() }));
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    loadFixtures().then(setFixtures, (cause: unknown) => {
      const message = cause instanceof Error ? cause.message : String(cause);
      log({ error: message });
      setFailure(message);
    });
  }, []);

  useEffect(() => {
    if (index >= candidates.length) log({ done: true });
  }, [index]);

  if (failure) return <Text color="danger">{failure}</Text>;
  if (!fixtures) return <Text color="textMuted">Cargando imágenes…</Text>;
  const candidate = candidates[index];
  if (!candidate) return <Text>Medición completa</Text>;

  return (
    <Session key={candidate.id} candidate={candidate}>
      {(engine) => (
        <Step
          candidate={candidate}
          engine={engine}
          fixtures={fixtures}
          startedAt={startedAt}
          onDone={() => setProgress((now) => ({ index: now.index + 1, startedAt: Date.now() }))}
        />
      )}
    </Session>
  );
}
