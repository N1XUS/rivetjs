# libs/ui/src/components/list-box

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/list-box`: a list of options to pick from, on cdk `ListBox`.

## Markup

| Part               | Element                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------- |
| root               | cdk `ListBox`, `role=listbox`, `data-slot=list-box`; `data-list-motion` when its options move |
| with `virtualized` | the same inside of cdk `CollectionVirtualizer`, with `data-ui-virtualized=true`               |

## Invariants

- `list-box-virtualized.tsx` is loaded on demand, so that ordinary lists do not carry the virtualizer. If the server drew such a list, `list-box.tsx` waits for that code first: else the first press on the list would be lost.
- It takes the finished class as `composed`, not `class`: `libs/compiler/class-merge.ts` would take a `class` there for one that overrides ours.
- The mark under the pointer is attached to every stacked list: the server cannot know whether `items` will ever change.
- Options move with `items` or in a filtered field (`ListMotionContext`); `isAnimated` of the list wins over the one of the field.

## Tests

- `libs/ui/tests/list-box{,.server}.test.tsx`.
