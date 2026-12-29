# libs/ui/src/components/breadcrumbs

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/breadcrumbs`: the way from the start page to this one, on `@rivetjs/cdk/breadcrumbs`. Ported from HeroUI v3.2.6 `packages/react/src/components/breadcrumbs`; `items` as data, `renderOverflow` and function children are ours.

## Markup

| Part      | Element                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------- |
| root      | cdk `Breadcrumbs` (`ol`), `data-slot=breadcrumbs`                                               |
| Item      | cdk `Breadcrumb` (`li`), `data-slot=breadcrumbs-item` > ui `Link` and the separator             |
| separator | lucide `ChevronRight`, or a `span` around the one of the app; `data-slot=breadcrumbs-separator` |

## Invariants

- The context is read where an entry is drawn (its class and its children), not in the body of Item: the body also runs when the list only counts its entries.
- The context has getters only while `separator` is a live prop.
- `separator`: a function is called for each entry, an element is copied for each entry, because it can only stand in one place.
- A function as `children` of an entry gets `{ isCurrent, isDisabled, separator }` and draws link and separator itself, for example with an `InlineSelect`.
- `items` without a function: an entry without an `id` is keyed by its place, so a new label or address keeps its element. A live list goes to the cdk as a function, because the cdk reads a plain value once.
- Folding (`overflowMode`, `showRoot`, `maxVisibleItems`) belongs to the cdk. The entry in place of the folded ones gets our class and a separator after it. Text children of an entry are its name in that menu.

## Tests

- `libs/ui/tests/breadcrumbs{,.server}.test.tsx`, types `collections-nav.types.tsx`; Chromium `libs/cdk/tests/breadcrumbs.browser.test.tsx`; pages: ui-docs `breadcrumbs-*`.
