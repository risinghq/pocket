import { defineConfig } from 'vitest/config';

// One zone with daylight saving, so local dates fall on the same days on every
// machine. The test workers inherit it.
process.env.TZ = 'America/New_York';

export default defineConfig({
  test: { environment: 'node' },
});
