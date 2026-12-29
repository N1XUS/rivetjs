# libs/ui/src/components/slide-to-confirm

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/slide-to-confirm`: a slider that confirms at its end. Everything that moves = `@rivetjs/cdk/slide-to-confirm` (its CLAUDE.md shows the attributes that it reads). Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File          | What                                                                  |
| ------------- | --------------------------------------------------------------------- |
| `root.tsx`    | `SlideToConfirm`: props, the bar, events. Start here                  |
| `flow.ts`     | the cdk controller: made at the first use, follows `state` of the app |
| `content.tsx` | Content with Label, Action, Thumb                                     |
| `result.tsx`  | Result: spinner, then check and answer                                |
| `context.ts`  | what the parts share; `useSlideToConfirm`                             |
| `labels.ts`   | words                                                                 |

## Markup

```
[slide-to-confirm] data-slide-to-confirm, data-state, data-disabled
  half left, half right       data-slide-half: the bar, two windows on one pill each
  Content
    Label                     data-slide-label > data-slide-text; hint beside it (data-slide-hint)
    Action                    data-slide-glow, data-slide-fill, data-slide-action
    Thumb                     role=slider, data-slide-thumb, data-rk
  Result                      spinner; data-slide-result > check, data-slide-result-label
  status                      role=status: says the state and the failure
```

## Invariants

- No script before the first press or key. With `state` of the app: it follows at the first use, or on load when the first state is not `idle`.
- Pictures: `undefined` = ours, `null` = none.
- `data-slide-text` holds plain words only, they go under the thumb letter by letter. Content of the app stands without it and moves as a whole.
- The app hears events first and can keep them; `onFocusOut` cannot be kept.
- Keys count only on the thumb: fields and buttons of the app inside keep theirs.

## Tests

- `libs/ui/tests/slide-to-confirm{,.server}.test.tsx`, `slide-to-confirm-parts.test.tsx`; movement: `libs/cdk/tests/slide-to-confirm*.browser.test.tsx`; pages: ui-docs examples `slide-to-confirm-*`.
