# libs/ui/src/components/tabs

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/tabs`: several contents in one place, with a strip of tabs to choose from. Ported from HeroUI v3.2.6 `packages/react/src/components/tabs` onto `@rivetjs/cdk/tabs`; the box around every list, the automatic mark and the motion are ours.

## Files

| File              | What                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `root.tsx`        | `Tabs`: context, classes, what moves                                       |
| `list.tsx`        | List with the box that scrolls it and its two buttons, ListContainer       |
| `scroll-strip.ts` | how far one press on a scroll button goes, in every direction              |
| `tab.tsx`         | Tab, the mark it brings, Indicator                                         |
| `panel.tsx`       | Panel, Separator                                                           |
| `tabs-motion.ts`  | `moveTabs`: loads `@rivetjs/cdk/tabs/motion`, a stand-in until it is there |
| `context.ts`      | what root, list and tabs share, classes per look                           |
| `props.ts`        | props of all parts                                                         |
| `index.ts`        | exports only                                                               |

## Markup

| Part      | Element                                                                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| root      | cdk `Tabs`, `data-slot=tabs`, `data-tabs-motion` = `swipe`, empty (no swipe) or missing (nothing moves)                                              |
| box       | `div[data-slot=tabs-list-container]` > ScrollShadow > list, then two `button[tabindex=-1]`; CSS shows a button while something is hidden on its side |
| List      | cdk `TabList`, `data-slot=tabs-list`                                                                                                                 |
| Tab       | cdk `Tab`, `data-slot=tabs-tab`; the words, then the mark                                                                                            |
| Indicator | cdk `SelectionIndicator`, `data-slot=tabs-indicator`, only in the chosen tab                                                                         |
| Panel     | cdk `TabPanel`, `data-slot=tabs-panel`                                                                                                               |
| Separator | `span[aria-hidden][data-slot=tabs-separator]`                                                                                                        |

## Invariants

- The scroller is the first child of the box: `scrollStrip` finds it there.
- The place a button scrolls to is never past an end (Safari on iOS ends a smooth scroll too early otherwise). From right to left `scrollLeft` is negative.
- `ListContainer` draws nothing. It hands class, attributes and `render` to the List inside it and makes that list at once: `Tabs` looks for the first tab while everything is made.
- Never two marks: the words of a tab are made before ours, an Indicator among them says so (`OwnMark.explicit`), one that comes later hides ours (`OwnMark.late`).
- A function child of a Tab stays a function: it gets the state of the tab.
- What goes to a cdk part as `class` is a constant from `stateClass` (`libs/ui/src/utils/state-class.tsx`), not a call in the JSX: a call would be a live prop.
- `tabs-motion.ts` waits for the motion (`await` at the top) only when the page has `data-tabs-motion`, so the first press moves. No page loads it before the first input.
- `orientation` is read once. Parts outside of `Tabs` have only the classes of the app.

## Tests

- `libs/ui/tests/tabs{,-parts,.server}.test.tsx`; Chromium `libs/ui/tests-components/tabs{,-motion}.test.ts`; pages: ui-docs `tabs-*`. Design: `docs/design/specs/2026-12-24-tabs-pages-design.md`.
