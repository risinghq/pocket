# Repository layout

pocket is a [bun workspace](https://bun.sh/docs/install/workspaces). Each app
under `apps/` is an Expo app, except `apps/api`, a Cloudflare Worker. Code that
more than one app uses lives in a package under `packages/`.

| Workspace                                       | Package            | Owns                                                              |
| ----------------------------------------------- | ------------------ | ----------------------------------------------------------------- |
| [`apps/atomic`](../apps/atomic)                 | `atomic`           | The expense tracker. Its manual is in `apps/atomic/docs/`.        |
| [`apps/agenda`](../apps/agenda)                 | `agenda`           | The calendar: events, tasks and birthdays, kept on the phone.     |
| [`apps/foco`](../apps/foco)                     | `foco`             | The focus timer: what you are doing, and a chime as time passes.  |
| [`apps/catalog`](../apps/catalog)               | `catalog`          | A gallery of every shared component. See [UI](ui.md#catalog).     |
| [`apps/segment`](../apps/segment)               | `segment`          | Offline image segmentation on the phone, to compare models.       |
| [`apps/starter`](../apps/starter)               | `starter`          | The app a new one is copied from.                                 |
| [`apps/api`](../apps/api/src)                   | `api`              | Sign-in and sync on Cloudflare. See [API](api.md).                |
| [`packages/app`](../packages/app/src)           | `@rising/app`      | The frame of an app: its start, its screens and Android's back.   |
| [`packages/ui`](../packages/ui/src)             | `@rising/ui`       | The theme and components the apps share. See [UI](ui.md).         |
| [`packages/store`](../packages/store/src)       | `@rising/store`    | What every app's SQLite store starts from. See [Store](store.md). |
| [`packages/dates`](../packages/dates/src)       | `@rising/dates`    | Periods and repeats. See [Dates](dates.md).                       |
| [`packages/expenses`](../packages/expenses/src) | `@rising/expenses` | The expense model, totals and store. See [Expenses](expenses.md). |

## Creating an app

```bash
bun run new-app habits
```

[`new-app`](../scripts/new-app.ts) copies [`apps/starter`](../apps/starter) to
`apps/habits`, puts the new name in place of `starter`, and installs the
workspace. The copy runs at once: it has a screen, a form, a store with one
table, a test, a Maestro flow and icons. The command ends with what to replace.
CI finds the new app by itself.

The starter is a workspace that CI checks and builds, so a change to the kit
that breaks it also fails there. Change it when every new app should start
differently.

## Starting an app

`AppRoot` waits until the look's fonts are loaded and the app's `prepare` is
done, then gives what `prepare` returned to the app. The splash screen stays
until the app's first drawing is on the screen. A failure in `prepare` crashes
the app, so it never stays on a blank screen.

```tsx
import { AppRoot } from '@rising/app';
import { quietFontAssets, quietLook } from '@rising/ui/quiet';

export function App() {
  return (
    <AppRoot prepare={openAppStore} look={quietLook} fonts={quietFontAssets}>
      {(store) => <Shell store={store} />}
    </AppRoot>
  );
}
```

`Screen` is a scrolling tab screen under the status bar, its title first.
`useBackToHome(atHome, goHome)` makes Android's back button return to the first
tab before it leaves the app.

`@rising/app` knows the phone: its splash screen, its insets and its buttons.
`@rising/ui` does not, so a component that needs an inset takes it as a prop.

## Layers

The folders and files directly under a `src` are its parts, and they stand in
layers. A part imports from the layers below its own. agenda's, from the top:

| Layer                              | Holds                                                          |
| ---------------------------------- | -------------------------------------------------------------- |
| `App`, `Root`, `Shell`             | What is on screen, and the way from one screen to the next.    |
| `screens`                          | One view of the app each.                                      |
| `form`, `onboarding`               | The sheet that writes an event, and the steps of the welcome.  |
| `components`, `event`, `calendars` | The pieces of the screens, drawn from the agenda.              |
| `data`                             | The store, the state in memory and the actions that change it. |
| `phone`, `files`                   | What the system keeps: calendars, notifications and files.     |
| `calendar`, `layout`               | The types and the rules. They know no screen and no database.  |

[`.oxlintrc.json`](../.oxlintrc.json) lists the layers of a workspace from the
lowest up. A new app starts with one, `data`, and gets a list of its own as it
grows. Lint holds three rules:

- `pocket/layers`: a part imports no part of a higher layer, nor another part of
  its own layer. A part the list leaves out, such as `App`, is above them all.
- `import/no-cycle`: no two files import each other, not even for a type.
- `pocket/own-box`: a component leaves its place to its parent. See
  [Styling](ui.md#styling).

The first and the last are ours, in [`scripts/lint`](../scripts/lint). When a
rule stops an import, move the code to the layer that owns it. Two parts of one
layer that need the same thing share it from a layer below.

## Rules

- An app may import a package. A package never imports an app.
- An app never imports another app.
- A dependency goes in the `package.json` of the workspace that imports it. The
  root `package.json` holds only the repository tools (`oxlint`, `oxfmt`).
- Every workspace with code defines a `typecheck` script, a `test` script when
  it holds logic, and a `build` script when it produces an artifact. The catalog
  holds only demos, so it has no tests. The root scripts run each script in
  every workspace that has it.
- A package ships its TypeScript source (`main` points at `src/index.ts`). The
  app's bundler compiles it, so a package has no build step.

## Installing

`bun install` at the root installs every workspace into one hoisted
`node_modules` ([`bunfig.toml`](../bunfig.toml)). Metro resolves packages from
there, and Expo finds the workspace root by itself, so the apps need no Metro
workspace settings.

`bun install` also applies the changes in [`patches/`](../patches), which hold
only until a release we can use has them:

- **`react-native-worklets` and `react-native-reanimated`** ask for a frame only
  when something moves, as 0.14 and 4.8 do. The versions here ask for one on
  every refresh of the screen, even while it is still.
- **`expo-calendar`** reads the reminders of all the events of a list in one
  query instead of one for each event. agenda builds it from source, since the
  package comes with its Android code compiled.
