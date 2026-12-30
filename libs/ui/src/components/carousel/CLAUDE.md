# libs/ui/src/components/carousel

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/carousel`: slides in a row. Movement, keys and roles come from `@rivetjs/cdk/carousel` (port of embla-carousel 8.6.0, MIT); this folder gives look, icons, the counter and the scrolling strip of thumbnails.

## Files

| File                  | What                                                                           |
| --------------------- | ------------------------------------------------------------------------------ |
| `carousel.tsx`        | root, content (window and row of slides), item                                 |
| `controls.tsx`        | previous, next, rotation control                                               |
| `tabs.tsx`            | dots and thumbnails, both on the tab list of the cdk                           |
| `counter.tsx`         | "2 / 5"                                                                        |
| `reveal-thumbnail.ts` | scrolls the strip to the selected thumbnail                                    |
| `context.ts`          | size, orientation and placement for the parts, classes per look, small helpers |
| `index.ts`            | exports only                                                                   |

## Markup

- `[data-slot=carousel]` > `[data-slot=carousel-viewport]` (`viewportClass`) > `[data-slot=carousel-content]` (`class`) > `[data-slot=carousel-item]`.
- Buttons `carousel-previous`, `carousel-next`, `carousel-rotation-control`: classes of our `Button`, own icons with `data-slot=…-icon`. The rotation control has both icons, css hides one by `data-rotating`.
- `carousel-dots` > `carousel-dot`, `carousel-thumbnails` > `carousel-thumbnail`: a function child gets the index. `Thumbnails` wraps it in a thumbnail unless `custom`.

## Invariants

- The root makes the carousel of the cdk inside the provider (`content()`): JSX makes its elements at once.
- `size`, `placement` and `class` are live: getters in the context, a function as class. `orientation` is read once.
- `CarouselContent` and `CarouselItem` write their live class out, without `liveClass`: they have no handlers, and the build keeps them awake only when it sees a function at the call site. Hidden in a helper, `data-snapped` stayed on the first slide (2026-12-30). Seen only on built pages: `cold` or the `ui-docs` build.
- `revealThumbnail` runs before the `onSelect` of the app, and only for a strip with `data-slot=carousel-thumbnails`. It never scrolls the page.
- Classes of `slotsOf` handed to another component need `// @rivet-class-resolvers slotsOf` in the same file (`libs/ui/tests/tv-merge-census.test.ts`).

## Tests

- `libs/ui/tests/carousel{,.server}.test.tsx`; Chromium `libs/ui/tests-components/carousel.test.ts`; pages: ui-docs `carousel-*`.
