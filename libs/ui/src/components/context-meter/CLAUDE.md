# libs/ui/src/components/context-meter

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/context-meter`: how full the memory of a conversation is, what takes the room, and a cleanup. Made of ProgressCircle, Popover, Disclosure, AnimatedNumber, TextSwap, Button. No cdk module. Spec `docs/design/specs/2026-12-26-ai-parts-design.md`.

## Files

| File | What |
| --- | --- |
| `root.tsx` | `ContextMeter.Root`: props, the numbers that follow from them. Start here |
| `trigger.tsx` | the button: Trigger, Ring, Percent |
| `panel.tsx` | the panel and its first lines: Popover, Header |
| `bar.tsx` | Bar: shares, the gap, the mark of the cleanup |
| `list.tsx` | List: a row per part, and one for the room that is left |
| `items.tsx` | what a part is made of; taking an item out, where the focus goes |
| `footer.tsx` | Footer: what happens next, the button that does it now |
| `cleanup.tsx` | one cleanup after the other, tokens it gave back |
| `context.ts` | what the root shares; `useContextMeter` |
| `types.ts`, `labels.ts` | data of the app, shared prop types; words |

## Markup

```
Trigger                        Button; data-full from `warnAt` on
  span > ProgressCircle        aria-hidden
  AnimatedNumber               the percent
Popover > div.__panel          data-full
  Header                       TextSwap, AnimatedNumber "124K of 200K"
  Bar                          aria-hidden, the list says the same
    span.__bar-part            per part + free room: --part-start, --part-share, --part-color, data-tone, data-dim
  List > DisclosureGroup
    [context-meter-part]       pointed at = its share of the bar stays lit
      row                      dot, name, tokens, share; a Disclosure trigger when the part has items
      ul > li[data-key]        name, tokens, CloseButton; data-fresh = came later, unfolds
  Footer                       TextSwap role="status", Button
```

## Invariants

- The meter changes no numbers: `onRemoveItem` and `onCleanup` tell the app, the app passes new ones. Freed tokens = `used` before a cleanup minus `used` after it.
- The bar is CSS: every part is pushed to its start and squeezed to its share with one transition, so neighbours always touch.
- Lists are drawn by id: a new object for the same part keeps its row, numbers roll in place.
- Items of the first picture do not unfold one by one (`isReady`), later ones do.

## Gotchas

- Rows sit on `disclosure__trigger` with the same specificity: `context-meter.styles.ts` imports `disclosure.css` first (TW-121), else rows are 36 px high.
- `cleanup.tsx` has no JSX: it creates signals, and the compiler gives keys to signals only in `.tsx`.
- Import `contextMeterVariants` straight from `styles/`, never through a file of this folder: +8 KB before the first input.

## Tests

- `libs/ui/tests/ai-parts.test.tsx`; ties of the stylesheets `libs/ui/tests/styles-split.test.ts`; production pages: ui-docs examples `context-meter-{basic,in-a-card,nearly-full}`.
