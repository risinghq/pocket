// Measures the release build of an app installed on a device:
//
//   ANDROID_SERIAL=emulator-5554 bun run measure agenda [RUNS]
//
// It opens the app from nothing RUNS times (10 unless given) and returns to it
// after each, then leaves it still and scrolls it three times. It prints the
// median of each cost with its lowest and highest, and takes about three
// minutes. The app comes to the front, but nothing is installed or cleared.
import { $ } from 'bun';

const STILL_SECONDS = 12;
const REPEATS = 3;

// Linux counts a process's CPU time in ticks of a hundredth of a second.
const TICK_MS = 10;

function fail(message: string): never {
  console.error(`measure: ${message}`);
  process.exit(1);
}

const app = process.argv[2] ?? fail('pass an app, such as "bun run measure agenda".');
const runs = Number(process.argv[3] ?? 10);
if (!Number.isInteger(runs) || runs < 1) fail('RUNS is a whole number from 1.');

// Named by hand, so that this never takes over a phone that happens to be attached.
const serial = process.env.ANDROID_SERIAL ?? fail('set ANDROID_SERIAL to a device.');
const id = `com.risinghq.${app}`;
const adb = `${process.env.ANDROID_HOME}/platform-tools/adb`;

/** Runs a command on the device. */
const shell = (command: string): Promise<string> => $`${adb} -s ${serial} shell ${command}`.text();

function numberIn(text: string, pattern: RegExp): number {
  const found = pattern.exec(text)?.[1];
  return found === undefined
    ? fail(`the device did not report ${pattern}:\n${text}`)
    : Number(found);
}

/** The CPU time the app's process has used so far. */
async function cpuMs(): Promise<number> {
  const stat = await shell(`cat /proc/$(pidof ${id})/stat`);

  // The process's name comes second, in parentheses, and can hold spaces.
  const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
  return (Number(fields[11]) + Number(fields[12])) * TICK_MS;
}

/** The CPU time the app uses while `act` runs on the device. */
async function cpuOf(act: string): Promise<number> {
  const before = await cpuMs();
  await shell(act);
  return (await cpuMs()) - before;
}

async function start() {
  const opened = await shell(`am start -S -W -n ${id}/.MainActivity`);
  await Bun.sleep(4000);

  return { open: numberIn(opened, /TotalTime: (\d+)/), cpu: await cpuMs() };
}

async function comeBack(): Promise<number> {
  await shell('input keyevent 3');
  await Bun.sleep(1000);

  return cpuOf(`am start -n ${id}/.MainActivity >/dev/null; sleep 3`);
}

/** The frames drawn while `act` runs on the device, and the CPU time they took. */
async function framesOf(act: string) {
  await shell(`dumpsys gfxinfo ${id} reset >/dev/null`);
  const cpu = await cpuOf(act);
  const frames = await shell(`dumpsys gfxinfo ${id}`);

  return {
    cpu,
    drawn: numberIn(frames, /Total frames rendered: (\d+)/),
    late: numberIn(frames, /Janky frames: (\d+)/),
  };
}

async function repeat<T>(times: number, act: () => Promise<T>): Promise<T[]> {
  const results: T[] = [];
  // One at a time, since each measures the whole device.
  // oxlint-disable-next-line no-await-in-loop
  for (let turn = 0; turn < times; turn += 1) results.push(await act());
  return results;
}

function report(name: string, values: readonly number[], unit: string): void {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length / 2;
  const median = ((sorted[Math.ceil(middle) - 1] ?? 0) + (sorted[Math.floor(middle)] ?? 0)) / 2;

  console.log(`${name.padEnd(26)}${median} ${unit} (${sorted[0]} to ${sorted.at(-1)})`);
}

// Android compiles an app on its own some time after an install, which makes it
// open faster. Only builds in the same state compare.
const compiled = await shell(`dumpsys package ${id} | grep -m1 -o 'status=[a-z-]*'`);
console.log(`${id}, ${runs} runs, compiled: ${compiled.trim().replace('status=', '')}`);

const opened = await repeat(runs, async () => ({ ...(await start()), back: await comeBack() }));
const still = await repeat(REPEATS, () => framesOf(`sleep ${STILL_SECONDS}`));
const scrolled = await repeat(REPEATS, () =>
  framesOf(
    'for turn in 1 2 3 4; do input swipe 540 1700 540 900 250; input swipe 540 900 540 1700 250; done'
  )
);

report(
  'open',
  opened.map((run) => run.open),
  'ms'
);
report(
  'open, CPU',
  opened.map((run) => run.cpu),
  'ms'
);
report(
  'return, CPU',
  opened.map((run) => run.back),
  'ms'
);
report(
  `still ${STILL_SECONDS} s, CPU`,
  still.map((run) => run.cpu),
  'ms'
);
report(
  `still ${STILL_SECONDS} s, drawn`,
  still.map((run) => run.drawn),
  'frames'
);
report(
  'scroll, CPU',
  scrolled.map((run) => run.cpu),
  'ms'
);
report(
  'scroll, late',
  scrolled.map((run) => Math.round((run.late / run.drawn) * 100)),
  '% of frames'
);
