# starter

The smallest app that uses everything the shared packages give: one screen, one
sheet and one table. `bun run new-app <name>` copies it, so what is right here
is right in the next app.

It is a workspace like the others. CI checks it, builds it and runs its flow on
an emulator, so it stays current with the kit. Run it from the repository root:

```bash
bun run --cwd apps/starter start
```

| Path                                                       | Owns                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------- |
| [`src/App.tsx`](src/App.tsx)                               | The start: the store, the look and its fonts.        |
| [`src/data/store.ts`](src/data/store.ts)                   | The schema, and every read and write.                |
| [`src/data/openAppStore.ts`](src/data/openAppStore.ts)     | Opens the database file.                             |
| [`src/data/NotesProvider.tsx`](src/data/NotesProvider.tsx) | What the screens read, and the actions they call.    |
| [`src/notes/`](src/notes)                                  | The example screen and its form. Replace them.       |
| [`tests/`](tests)                                          | A test that uses the screen over an in-memory store. |
| [`.maestro/start.yaml`](.maestro/start.yaml)               | The flow that runs on the installed app.             |
| [`scripts/icon.ts`](scripts/icon.ts)                       | Draws the icons in `assets/`. Change its `glyph`.    |
