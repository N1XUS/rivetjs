---
name: rivet-component-architecture
description: Use when adding, changing, reviewing or auditing the public API of a component in libs/ui or libs/cdk - its parts, children, slots, render functions, hooks, context, icons, words, or how an attach controller writes into markup. Also when somebody asks how to customise a component, replace one piece of it, lay it out another way or show its state elsewhere, and when a component is one closed piece.
---

# Rivet component architecture

**The component owns behaviour, names, keys and motion. The app owns everything that is drawn.** The look we ship is one arrangement of public parts, and an app can take over any piece of it without losing the rest.

How it looks and moves: `rivet-component-design`. Code for every rule here: [references/patterns.md](references/patterns.md). Read it before writing types.

## Order of work

1. Pick the kind (below).
2. Write the **uses sheet**, then the **who writes the DOM** table. Both go into the spec or the hand-back, before types and code. A use that cannot be written shows a hole in the API: fix the API.
3. Types, cdk contract, markup.
4. Each use on the sheet becomes a test (it renders, then still works after a state change) and the ones an app is likely to need become docs examples under "Customization".

## Kinds

| Kind | Tell | Has to offer |
| --- | --- | --- |
| **Surface** | wraps or decorates what the app gives it (`Aurora`, `BorderBeam`) | `children`, `class`, `style`, rest, `data-slot`, CSS variables or props for colour, size, speed. No parts. |
| **Control** | one thing with a few regions (`MorphButton`, `RulerSlider`) | parts, icons, words, state |
| **Drawn from data** | the component loops over the app's data (`DeliveryPicker`, `OrderBook`, `HomePlan`) | all of Control, and every repeated item is a part with its own function child |

## Uses sheet (required)

Write real TSX, 3 to 10 lines each. "Not possible" is a finding, "not needed" wants a reason.

| # | Use | Proves |
| --- | --- | --- |
| 1 | Plain, shortest form | good default |
| 2 | Same parts in another order, one left out, the app's own element between them | regions are parts, layout is free |
| 3 | One region redrawn, the rest untouched | default is made of the public parts |
| 4 | One repeated item drawn differently (badge, picture), the others as they were | item function child, default pieces handed over |
| 5 | Own icon, own words, another language, own number or date format | nothing is fixed |
| 6 | Own element or router link in place of ours | `render` |
| 7 | State shown outside and deep inside: a summary next to it, a component of the app in an item | hook, callback, or signal |
| 8 | An app's button that runs an action of the component (next, retry, close) | exposed actions |
| 9 | Own class and style on every visible piece, while it moves | styling hooks |

## Who writes the DOM (required)

One row per element whose text, attributes, style or children change after the first picture.

| Element | Text by | Attributes and style by | What if the app puts its own content here | What if it is missing |
| --- | --- | --- | --- | --- |
| price | cdk `rollNumber` | cdk | app's content stays, cdk writes nothing inside | skipped |

One writer per cell. cdk moves wrappers; it writes text only into an element that carries the data attribute for that text, and that attribute sits on **our default piece**, never on a wrapper the app can fill.

## Rules

**Parts**
- Every region a person can point at is an exported part; `Object.assign(Root, { … })` as a plain const.
- The default is built from those same parts, `children ?? default`, at each level: all, one part, one text. No private markup for the default.
- A wrapper takes `children`. `Omit<…, "children">` needs a reason in JSDoc (native `input`, canvas).
- Data shorthand (`label`, `items`) assembles the parts; with children it gives way and warns in dev.
- Folded wrappers stay exported and have a way out.

**State for custom content**
- Function child: `(state) => Content`, called through `renderChildren`, state as accessors plus the actions that belong to that piece. Raw value and formatted value both.
- The loop says which item (`(day) => <X.Day day={day}>`), the part's own function child says how it is drawn. The state object also hands over our drawing as `defaultChildren()`, so a badge does not cost a rewrite.
- The same object from a public hook `use<Name>()` / `use<Name>Item()`. Outside the root it throws with the part's name.
- State an app may want elsewhere: a callback or signal on the root. Continuous progress: CSS variable + callback.
- Costs nothing unless used: signals for custom content are made only when there is a function child or a hook reader, controllers still load on demand.

**Custom content never costs behaviour**
- The part keeps role, name, native input, keys, hit area, `data-*` and drag. The accessible name comes from data, not from what is drawn.
- Buttons and links inside custom content keep their click, keys and press.
- Copies made for motion (ghosts, drag pictures) are clones of the real node, so they show the custom content, without ids.
- Behaviour finds parts by its own `data-<name>-*`, never by class, `data-slot`, tag or position.

**Icons, words, formats**
- Icon: `children ?? <Icon />` inside a wrapper that keeps class, state and `aria-hidden`. Where no child fits: a prop with `undefined` = ours, `null` = none, content = yours. Two-state icons: function child or one part per state.
- Words: `labels?: Partial<…>` on the root, functions where a number or name goes in. No English without a prop, spoken text included.
- Numbers and dates: `locale` and `format…`; one place formats, cdk and server use it.

**Every part**
- `class` last, rest attributes, `ref`, `data-slot`, `data-*` for state, sizes and colours as CSS variables, `render` through `dom.*` or the cdk contract.
- Spread order: replaceable (`aria-label`, `role`, `data-slot`) before `{...rest}`, what behaviour reads after it. Handlers run together, the app's first. `style` is merged, never replaced.
- A typed prop that the code ignores is a bug.

**What we shipped stays**: opening a component up does not change its default markup, look or motion. Compare before and after.

## Files and comments

Somebody who opens the folder for the first time finds the place to change in a minute. Model: `libs/cdk/promo-code` + `libs/ui/src/components/promo-code`.

- **One file per job**, named after it. cdk: `types.ts`, `attach.ts` (the states and nothing else), one `create<Thing>()` module per thing that moves or speaks, `<thing>-events.ts` (events → named actions), `parts.ts`. ui: `root.tsx`, one file per group of parts, `context.ts`, `labels.ts`, `index.ts` with exports only.
- **Sizes that ask for a cut**: file over 300 lines, function over 60 (component 90), more than 6 `let` shared by one closure. `attach<Name>` itself is only wiring and short named functions.
- **Little to hold in the head at once** (user rule 2026-12-27): cognitive complexity of a function ≤ 15 (one point per branch or loop, one more per level of nesting), ≤ 4 parameters (more = one named object), early return instead of nesting, no nested ternary, a long condition gets a name (`hasMovedOn`), a boolean parameter that switches behaviour becomes two functions. State that changes together lives in one object, not in five `let`.
- **Smells to look for while cutting**: the same block twice, a helper that already exists, a flag nobody reads, state that could be worked out from other state, a value copied by hand from css, a listener / timer / observer without an end, a function that does what its name does not say.
- **Bottlenecks to look for**: measuring (`getBoundingClientRect`, `getComputedStyle`, `querySelector`) per frame, per pointer move or per row (measure once at the press); reading layout between two writes; work for every row when one changed; an effect that reads more signals than it needs; a listener that is always on although it matters only while dragging. Fix one only with a number before and after.
- **Shared small things, never a copy** (35 components had one): `libs/ui/src/utils/given.ts` for a prop that is a value, an accessor or a two-way Signal (`Given`, `readGiven`, `storeGiven`, `writeGiven`), `libs/ui/src/utils/part-props.ts` for the props of parts (`ElementProps`, `PartProps`, `PartChildren`, `StyleProp`).
- **Events stay on the element, never in a spread object** (measured 2026-12-27, user ruling): a spread compiles to `_spread`, which rebuilds the object when a live attribute changes, and the server no longer knows at build time which events the element listens to. The same loss with `onClick={events.click}` and with an imported function. Two forms keep it: an arrow with one call, `onClick={(event) => events.click(event)}`, and a function declared in the component. With 5 or more events every handler is one of these two; the code behind them lives in `<thing>-events.ts`.
- **Listeners go through Rivet** (user rule 2026-12-29): an event of our own element is an `on…` in its JSX; `window`, `document`, a media query or an option like `passive` is `clientEvent` from `@rivetjs/runtime/dom`, in a component, a `use…` function or a `clientEffect` of a `.tsx` file. It batches, ends with its owner and stays quiet afterwards; `standalone: false` when it must not wake a page by itself. `addEventListener` is left to `attach<Name>` controllers and `.ts` modules, always with its removal in `destroy` or a `signal`: a date picker that left the page open kept a key listener on `window` for good.
- **Order**: public first, helpers below, in the order they are called. An action reads as a list of named steps.
- **Names say the thing**: `giveUp`, `hasMovedOn`, `SHORTEST_CHECK`. No `look`, `go`, `come`, `settleAt`; no nested ternaries.
- **Typedoc on every interface, type, class, each of their members, and every named function**, internal ones too (user rule 2026-12-26). At least 5 words: what it is, and what it is for or when to use it. `/** Keeps people from opening, asking and removing. */`, not `/** Disabled state. */`. `@default` comes on top of the words.
- **Any other comment says why, in one line.** What the code does is said by its names. Markup and invariants live in `CLAUDE.md`, history in the spec, never in a file header.
- **Lines of 110**: `libs/ui/src/components/**` has it already; a cdk folder goes to `overrides` in `.prettierrc.json`, then format it.
- **Cutting a ui file can change the order of stylesheets.** A slot class on another ui component (`<Button class={SLOTS.x()}>`) that ties with it may lose afterwards (seen: rows 40 px instead of 32). Import the other sheet first in `<name>.styles.ts` (TW-121 in `libs/ui/styles/TWEAKS.md`), add the pair to `COMPOSED` in `styles-split.test.ts`, compare sizes on a production page.
- **Check**: `node .claude/skills/rivet-component-architecture/scripts/readable.mjs <folder…>` finds nothing (`--summary` for one line per folder).
- **Cutting an older one**: tests stay untouched and green, old and new build compared in every state (boxes, text, pixels), bytes before and after in the hand-back.

## Audit

Kind first, then the uses sheet from the current code: for each use write the TSX or the line that stops it. One section per component:

```md
### DeliveryPicker — data, 516 lines
Works: 1, 2, 5 words. Stopped: 3, 4, 6, 7.
| P | Use | What stops it (`file:line`) | Change (types) | cdk change | Writer after it |
```

- **P1**: a common wish has no way at all, or custom content breaks or is overwritten. **P2**: possible only by copying or CSS tricks. **P3**: uneven naming, missing hook on a rare piece.
- Each row can be built from the row alone: exact types, exact file, what cdk must stop writing or start skipping, test and example to add.
- Pull the same finding in several components into one shared change at the top.
- Say what you read and what you ran. No row without a use that fails.
- Surface that is fine: one line, "nothing to do".

## Common mistakes

| Seen | Instead |
| --- | --- |
| One big `renderItem(item)` with plain values | item part + function child with accessors |
| `children(values)` called in the body | `renderChildren`, or the first value freezes |
| `typeof children === "function"` alone | also `!isSlot(children)`: JSX children are functions |
| JSX built before the `Provider` | build it in a function called inside |
| An option per wish (`showIcon`, `iconPosition`, `customX`) | a part |
| `textContent` written into a wrapper | own inner element with the data attribute |
| Hook for everything, no parts | parts first, hook for depth |
