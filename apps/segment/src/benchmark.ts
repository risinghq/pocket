export type Timing = {
  runs: number;
  min: number;
  median: number;
  p90: number;
  max: number;
};

/** Reduces per-run milliseconds to the numbers a phone comparison needs. */
export function summarize(samples: readonly number[]): Timing {
  if (samples.length === 0) throw new Error('summarize needs at least one sample');
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)]!;
  return {
    runs: sorted.length,
    min: sorted[0]!,
    median: at(0.5),
    p90: at(0.9),
    max: sorted[sorted.length - 1]!,
  };
}

/** Times `run` after `warmup` untimed calls, so the first-call cost stays out of the numbers. */
export async function measure(
  run: () => Promise<unknown>,
  { warmup, runs }: { warmup: number; runs: number }
): Promise<Timing> {
  // Runs are sequential on purpose: overlapping inference would time the contention.
  // oxlint-disable-next-line no-await-in-loop
  for (let i = 0; i < warmup; i++) await run();
  const samples: number[] = [];
  for (let i = 0; i < runs; i++) {
    const started = performance.now();
    // oxlint-disable-next-line no-await-in-loop
    await run();
    samples.push(performance.now() - started);
  }
  return summarize(samples);
}
