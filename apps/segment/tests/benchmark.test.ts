import { describe, expect, it } from '@jest/globals';
import { measure, summarize } from '../src/benchmark';

describe('summarize', () => {
  it('reports the median and the 90th percentile of unsorted samples', () => {
    const timing = summarize([90, 10, 30, 20, 50, 40, 70, 60, 80, 100]);
    expect(timing).toEqual({ runs: 10, min: 10, median: 50, p90: 90, max: 100 });
  });

  it('accepts a single sample', () => {
    expect(summarize([7])).toEqual({ runs: 1, min: 7, median: 7, p90: 7, max: 7 });
  });

  it('refuses an empty list', () => {
    expect(() => summarize([])).toThrow('at least one sample');
  });
});

describe('measure', () => {
  it('runs the warm-up calls without timing them', async () => {
    let calls = 0;
    const timing = await measure(async () => void calls++, { warmup: 2, runs: 3 });
    expect(calls).toBe(5);
    expect(timing.runs).toBe(3);
  });
});
