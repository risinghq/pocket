# UI

`@rising/ui` holds the theme and components every app shares. An app picks a
look, and every component takes its colors and typeface from it. Sizes, spacing
and motion are the same in every look.

## Looks

A `Look` is a light and a dark palette plus a typeface.

| Entry              | Holds                          | Design                                                                                                |
| ------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `@rising/ui/quiet` | `quietLook`, `quietFontAssets` | White or pure-black screens, grey surfaces, one dark accent, Inter. atomic and foco use it.           |
| `@rising/ui/soft`  | `softLook`, `softFontAssets`   | White cards on a blue-grey page, a blue accent, black floating controls, Google Sans. agenda uses it. |

The quiet palette, the sizes and the motion follow the design of the
[Dime](https://github.com/rafsoh/dimeApp) iOS app. Dime is GPL-3.0, so this
package reuses only its design values and none of its code or assets.

There is no default look: the theme and the components know none by name. Each
has an entry of its own, so an app bundles only the fonts it draws. To add a
look, write `src/looks/<name>.ts`, give it a path in the package's `exports`,
and show it in the catalog.

Inter and Google Sans cover many scripts, up to 2 MB a weight. The kit keeps
Latin cuts of them in `packages/ui/assets`. Text in another script is drawn in
the phone's own font. After an update of an `@expo-google-fonts` package, write
the cuts again:

```bash
./scripts/subset-fonts.sh
```

## Using it

Add `"@rising/ui": "workspace:*"` to the app's dependencies and start the app
from [`AppRoot`](architecture.md#starting-an-app), which loads the fonts of its
look and wraps the app in `ThemeProvider`.

`ThemeProvider` follows the system light or dark setting. Pass `scheme="light"`
or `scheme="dark"` to force one. `useTheme()` returns the scheme, its `colors`,
`textStyle()`, `space` and `radii`. Every component calls it, so a test renders
one inside a `ThemeProvider` too.

## Styling

The package styles with `StyleSheet` and the theme, not NativeWind. A package
that depends only on React Native works in any app, and Reanimated animates
plain style objects.

A component styles what is inside its own box: fill, padding, radius, and the
gaps between its parts. The parent decides where that box goes and how much room
it takes. So the root of a component sets no `margin`, `flex` or `alignSelf`,
and a parent that needs one passes it as `style`:

```tsx
<ValueTile label="Empieza" value="9:00" style={styles.half} />
```

Lint holds this in the apps too, with `pocket/own-box`. Only a screen may set
`flex` on its root, because it fills the phone.

## Entry points

| Import             | Holds                                         |
| ------------------ | --------------------------------------------- |
| `@rising/ui`       | The theme and the components any app can use. |
| `@rising/ui/quiet` | The quiet look and its fonts.                 |
| `@rising/ui/soft`  | The soft look and its fonts.                  |

A part that knows a subject stays in the app that has it. atomic keeps its
amounts, number pad and budget cards in [`src/money`](../apps/atomic/src/money).
When a second app needs such a part, move it to a package of its own.

## Tokens

| Token          | Source                                                    | Use                                                                                       |
| -------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `colors`       | [`colors.ts`](../packages/ui/src/theme/colors.ts)         | Semantic colors per scheme. Components never use a hex value.                             |
| `toneColors()` | [`tones.ts`](../packages/ui/src/theme/tones.ts)           | A wash, an ink and a dot for a color a person picks, legible in both schemes.             |
| `textStyle()`  | [`typography.ts`](../packages/ui/src/theme/typography.ts) | From `useTheme()`: size, line height, font and tracking for a text variant.               |
| `space`        | [`layout.ts`](../packages/ui/src/theme/layout.ts)         | Padding and gaps on a 4-point grid.                                                       |
| `radii`        | [`layout.ts`](../packages/ui/src/theme/layout.ts)         | Corner radii, from 6 for chips to `full` for pills.                                       |
| `shadows`      | [`shadows.ts`](../packages/ui/src/theme/shadows.ts)       | `boxShadow` values for a part that rests on a track or follows a finger.                  |
| `springs`      | [`motion.ts`](../packages/ui/src/theme/motion.ts)         | `snappy` for presses, `smooth` for things moving into place, `gentle` for large surfaces. |
| `durations`    | [`motion.ts`](../packages/ui/src/theme/motion.ts)         | 150, 200 and 300 ms for timed fades.                                                      |
| `haptic()`     | [`haptics.ts`](../packages/ui/src/theme/haptics.ts)       | Feedback on a press, a selection or a result.                                             |

### Type

Every platform draws the look's own typeface, one family per weight, so a screen
looks the same on iOS and Android. The text variants follow the iOS Dynamic Type
sizes, plus three for numbers: `hero` (65) for a screen's main figure, `display`
(56) for a number being typed and `amount` (34) for a total inside a card. A
typeface also sets the tracking for a size. Inter carries its
[dynamic tracking](https://rsms.me/inter/dynmetrics/): neutral at caption size,
tighter as the text grows. Apply `tabularNumbers` to any amount so its digits
keep the same width.

### Haptics

A haptic marks a commit, not a touch. Confirming an amount, switching tabs,
opening the add screen, changing a segment or a toggle, and a toast play one. A
plain press on a row, card or key plays none.

`setHapticLevel` picks which play, and the app sets it from the user's Vibración
setting:

| Level       | Plays                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `off`       | Nothing.                                                                                                                 |
| `essential` | Outcomes: `success`, `warning` and `error`, so a saved or failed toast. Also `lift`, when something held can be dragged. |
| `all`       | All of those, and every switch, segment, tab and confirm too.                                                            |

### Springs

A spring is written as a response, the seconds one undamped oscillation takes,
and a damping fraction. `spring(response, fraction)` converts that to the mass,
stiffness and damping Reanimated's `withSpring` takes.

### Motion

An app builds its motion from these parts, and writes no animation of its own
until none of them fits:

| The motion                                  | Use                                            |
| ------------------------------------------- | ---------------------------------------------- |
| Content arrives, alone or one after another | `Enter`, with `from` and `order`               |
| A page turns to the next or the previous    | `Enter` with a new `key`, `from` right or left |
| A section opens under what was pressed      | `Expand`                                       |
| A total changes after an action             | `RollingNumber`                                |
| A press starts work that takes a while      | `busy` on the `Button`                         |
| An action cannot be undone                  | `HoldButton`                                   |
| A control changes its fill with its state   | `fillTransition` in its style                  |

Motion explains a change or answers a press. What a person does all day, such as
switching tabs or typing an amount, does not wait for one.

Animate `transform` and `opacity`. `Expand` animates a height because it pushes
what follows it.

Reanimated skips an animation when the phone asks for less motion. A part whose
fade still helps sets `ReduceMotion.Never` on it and drops only the movement:
`Enter` and the sheets fade in place.

### Surfaces

Four greys stack in this order: `background` for the screen, `card` for a
grouped list, `surface` for a control resting on the screen (a key, a segmented
track), and `raised` for a control lifted off a surface (the selected segment).
`track` is the empty part of a toggle or progress bar. `tints` holds the
category colors an `IconTile` sits on; they are the same in both schemes.

In the soft look `surface` has the page's color, because its controls rest on
cards. `accentMuted` washes a selected chip or tile. `inverse` fills a control
that floats over content, such as the floating `SegmentedControl`. `scrim` dims
the screen behind a sheet, and `knob` is the moving part of a toggle.

## Components

| Component                     | Use                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Text`                        | Any text. Takes a `variant`, `weight`, color name and `tabular`.                                                                                                                                     |
| `PressableScale`              | The base of every tappable control: shrinks on a spring while held. `feedback` adds a haptic on press.                                                                                               |
| `Button`                      | `primary` (dark accent), `secondary` (grey) or `plain`, in `regular` or `small` (pill) size. `busy` shows a spinner and ignores presses.                                                             |
| `HoldButton`                  | Confirms what cannot be undone: it fills while held for a second and drains when let go. A screen reader acts with its double tap.                                                                   |
| `Enter`                       | Content that fades in as it mounts, from its place, below or a side.                                                                                                                                 |
| `Expand`                      | Content that opens under what was pressed and pushes the rest down.                                                                                                                                  |
| `RollingNumber`               | A number whose digits roll to the new value.                                                                                                                                                         |
| `IconTile`                    | A rounded square with an emoji or icon on a tint, for categories and settings rows.                                                                                                                  |
| `ListSection`, `ListRow`      | A titled grey card of 48-point rows with hairlines between them. A row with `onPress` shows a chevron.                                                                                               |
| `SegmentedControl`            | Two to four choices on a grey track; the selected pill slides on a spring. `variant="floating"` is a dark capsule over a screen's content, as its navigation.                                        |
| `Toggle`                      | An on/off switch, green when on.                                                                                                                                                                     |
| `ProgressBar`                 | How much of a whole is done. The fill springs to its new value.                                                                                                                                      |
| `ToastProvider`, `useToast()` | A dark pill near the bottom that confirms an action and leaves on its own.                                                                                                                           |
| `TabBar`                      | Icon tabs with the dark add capsule in the middle. It holds no routes: the app maps `active` and `onChange` to its navigator.                                                                        |
| `PeriodPicker`                | The period on screen between back and forward arrows. `canNext={false}` stops at the current period.                                                                                                 |
| `BarChart`, `showsAverage()`  | Bars on faint tracks with labels under them. While a bar is `current`, the others dim. The dashed average shows only when a quarter of the elapsed bars hold data.                                   |
| `Sheet`                       | A bottom panel over a dimmed screen. Tapping the dim or dragging its title down closes it; it stays mounted until it has slid away. `onBack` adds a way back from a page inside it.                  |
| `ChoiceSheet`                 | A sheet that asks one question with a few answers. `destructive` draws the answers as deletions.                                                                                                     |
| `PageSheet`                   | A sheet as tall as the screen for a task of its own, with a close button, a title and an action that stay while its content scrolls.                                                                 |
| `Card`, `FieldGroup`          | A large rounded surface. A `FieldGroup` draws hairlines between its rows.                                                                                                                            |
| `SeparatedRows`               | Hairlines between rows, for a surface that is neither a list nor a form.                                                                                                                             |
| `FieldRow`                    | One field of a form. Its choices open under it when `expanded`, so a form needs no second sheet.                                                                                                     |
| `FieldInput`                  | A form row the person types into, named by its placeholder.                                                                                                                                          |
| `ValueTile`                   | A large value, such as a start time, that opens its editor.                                                                                                                                          |
| `Wheel`                       | A short column of values that snaps to the one in the middle, for hours and minutes.                                                                                                                 |
| `Chip`, `ChipRow`             | A pill that acts or holds a choice, `small` when it should stay quiet. A `ChipRow` is one choice from many: it scrolls sideways, keeps the choice in view and can hold a `leading` control in place. |
| `Badge`                       | A short word on a wash of its tone, or `outlined` for something lighter. `small` fits a cell of a grid.                                                                                              |
| `Avatar`, `AvatarStack`       | A person's initials on a color of their own. A stack overlaps three and counts the rest.                                                                                                             |
| `PersonChip`                  | One person in a field that lists people. Pass `onRemove` once the person is tapped, so the list stays calm.                                                                                          |
| `Disc`                        | A round mark behind a day's number, or a dot on its own, whose fill can come and go.                                                                                                                 |
| `RoundButton`                 | A circle with one icon: `raised` on a page, `sunken` on a card, `accent` for the main action.                                                                                                        |
| `Field`                       | A caption over one control, for choices a row cannot hold.                                                                                                                                           |
| `EdgeFade`                    | Fades content that scrolls under the status bar or a floating bar into the page.                                                                                                                     |
| `EmptyState`                  | What a screen shows before it has data: an emoji, a title, a line of why and an optional action.                                                                                                     |

React Native's `PanResponder` drags the sheets, so the package needs no gesture
library.

`useSheet()` holds a sheet's open state and the record it shows. The record
outlives the closing slide, and `session` changes on every `show`, so a form
keyed on it starts fresh. `useMinute(clock)` returns the time, refreshed at each
turn of the minute while the app is in the foreground. Call it in the small part
that shows the time, since that part renders every minute. A screen that only
needs the day passes a function that reads it, `useMinute(clock, dayOf)`, and
renders at midnight. `useSwipe(onSwipe)` tells a sideways swipe from a scroll,
for a view that turns pages.

`withAlpha(color, alpha)` turns a `#RRGGBB` color into `rgba()`, for a wash of a
color a person picked.

Interactive components expose their state (selected, checked, disabled,
progress) through `aria-*` props, which React Native reads on both platforms.

Labels a component draws itself, such as the tab bar's "Agregar", default to
Spanish and can be overridden by prop where the component offers one.

## Catalog

[`apps/catalog`](../apps/catalog) shows the kit live, in either look and either
scheme. Its tabs hold three pages: parts, forms and motion. Change a component
and check it there before an app uses it:

```bash
bun run --cwd apps/catalog start
```

Scan the QR code with Expo Go, or press <kbd>a</kbd> for a running Android
emulator. The header's Sobrio/Suave control switches the look, and Claro/Oscuro
the scheme.

Each demo is one file in its page's folder, such as `src/motion/RollDemo.tsx`.
For a new component, write a `<Name>Demo` there and add it to the page.

## Testing

[`docs/testing.md`](testing.md) describes how the tests run. A component test
renders a small harness that uses the component as a screen would, and asserts
what a user sees or what a screen reader announces.

Reanimated's animated styles do not reach the rendered tree under Jest, so a
test cannot see an element fade or slide. A test of a timed component, such as
the toast, uses real timers and a short duration.
