// Turns the benchmark's logcat lines (one JSON object per line) into a
// markdown table of median milliseconds, one row per model and one column per photo.
//
//   node report.mjs bench-Phone-20261207-2140.jsonl
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('usage: report.mjs FILE');
  process.exit(2);
}

const rows = readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const images = [...new Set(rows.filter((r) => r.image).map((r) => r.image))];
const models = [...new Set(rows.filter((r) => r.model).map((r) => r.model))];

console.log(`| model | load s | ${images.map((i) => `${i} median / p90 ms`).join(' | ')} |`);
console.log(`| --- | --- | ${images.map(() => '---').join(' | ')} |`);
for (const model of models) {
  const own = rows.filter((r) => r.model === model);
  const failed = own.find((r) => r.error);
  if (failed) {
    console.log(`| ${model} | failed: ${failed.error} |`);
    continue;
  }
  const load = (own[0].loadedMs / 1000).toFixed(1);
  const cells = images.map((image) => {
    const r = own.find((o) => o.image === image);
    return r ? `${r.median.toFixed(0)} / ${r.p90.toFixed(0)}` : '-';
  });
  console.log(`| ${model} | ${load} | ${cells.join(' | ')} |`);
}
