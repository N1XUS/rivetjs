# libs/cdk/promo-code

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/promo-code`: `attachPromoCode(root, { onApply, onRemove, onAnswer, onStateChange, onNote, answer, normalize, isDisabled, isListening, isSilent, …words })` → `{ state, handle, open, apply(code?), remove, show, line, destroy }`; `normalizeCode`. ui = `@rivetjs/ui/promo-code`. Spec `docs/design/specs/2026-12-24-shop-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | options, answers, controller |
| `attach.ts` | the states: open, close, apply, remove, show an answer. Start here |
| `pill-events.ts` | click, focus, typing, keys → the actions of `attach.ts` |
| `pill.ts` | width of the pill |
| `pill-state.ts` | writes a state into the attributes of the parts |
| `first-answer.ts` | what the server drew, against what the app says now |
| `words.ts` | the reason under the field, the line for screen readers, the shake |
| `amounts.ts` | amounts that follow from the code, one after the other |
| `discount-row.ts` | the row that comes and goes |
| `parts.ts` | finds the parts by attribute |

## Markup

```
[data-promo-code]              gets data-state, data-note, data-active (width is changing)
  [data-promo-pill]            CSS gives each state its width; gets --promo-code-end
    [data-promo-skin]          the surface, cut while the width changes
    input[data-promo-input]
    [data-promo-text]          the accepted code as text, where the letters of the field stood
    [data-promo-end]           [data-promo-apply], [data-promo-remove]
  [data-promo-note]            the reason
  [data-promo-status]          role="status"
  [data-promo-discount]        [data-promo-name], [data-promo-off]
```

## Invariants

- One question at a time; `turn` counts them, a late answer of an older one is ignored.
- `apply(code)` works from every state but `checking`. Over an accepted code: no answer = the accepted one comes back; same code = nothing. Focus goes to the field after a refusal only when the code was typed.
- Any part may be missing or come later: `parts.x` looks it up at every read. Never keep one across time.
- Text is written only into elements with their own attribute (`note`, `text`, `name`, `off`, `status`). ui leaves the attribute out where an app draws.
- Listeners sit on the root and act for targets in the pill. `defaultPrevented` = the app said no. ui passes `isListening: false` and calls `handle` from its JSX handlers: a native listener would run before the delegated ones of the app.
- Width of the pill per state = CSS; the way between = `clip-path` of the skin. `--promo-code-end` = width of the button on show, written with the state.
- Accepted code = text (`data-promo-text`); the input is `hidden`, a form still reads it.

## Tests

- `../tests/promo-code.browser.test.tsx`; ui parts with content of an app `../tests/shop-parts.browser.test.tsx`; ui `libs/ui/tests/{promo-code.server,lost-tap}.test.tsx`; production pages: ui-docs examples `promo-code-*`.
