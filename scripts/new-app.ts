// Creates an app from apps/starter:
//
//   bun run new-app habits
//
// It copies the starter's files, puts the new name in place of "starter", and
// installs the workspace.
import { $ } from 'bun';
import { existsSync } from 'node:fs';

const starter = 'apps/starter/';
const root = new URL('..', import.meta.url).pathname;

function fail(message: string): never {
  console.error(`new-app: ${message}`);
  process.exit(1);
}

/** The app's name, which also ends its Android package id, so it takes no hyphen. */
function readName(): string {
  const name = process.argv[2] ?? '';

  if (!/^[a-z][a-z0-9]*$/.test(name)) {
    fail('pass a name of lowercase letters and digits, such as "bun run new-app habits".');
  }
  if (existsSync(`${root}apps/${name}`)) fail(`apps/${name} exists already.`);

  return name;
}

/** The starter's files under git, without its README, which is about the starter. */
async function starterFiles(): Promise<string[]> {
  const files = await $`git ls-files ${starter}`.cwd(root).text();

  return files
    .trim()
    .split('\n')
    .filter((file) => file !== `${starter}README.md`);
}

async function copy(file: string, name: string): Promise<void> {
  const source = Bun.file(root + file);
  const target = `${root}apps/${name}/${file.slice(starter.length)}`;

  if (file.endsWith('.png')) {
    await Bun.write(target, source);
    return;
  }

  const text = await source.text();
  await Bun.write(target, text.replaceAll('starter', name));
}

const name = readName();
const files = await starterFiles();

await Promise.all(files.map((file) => copy(file, name)));
await $`bun install`.cwd(root);

console.log(`
apps/${name} is ready. Start it with:

  bun run --cwd apps/${name} start

Then make it yours:

- Replace the notes in src/data and src/notes.
- Draw its icon in scripts/icon.ts and run "bun run --cwd apps/${name} icon".
- Write its README.md, and add it to the tables in README.md and
  docs/architecture.md.
`);
