# libs/cdk/typing-presence

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/typing-presence`: `attachTypingPresence(root, options)` → `{ show(isTyping, isNew), destroy }`. Base = `../gestures` (`springValue`, `glide`), stage for words = `../text-transition/stage.ts`. ui = `@rivetjs/ui/typing-presence`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-typing-presence]` > `[data-typing-skin]`, `[data-typing-content]`, `[data-typing-dots]` (three children).
- What CSS has to do for each state: `[data-typing]` = root has the fixed size of the dots, content `display: none`, dots shown in the lower start corner; `[data-landing]` = dots still shown; neither = content only.
- The controller owns `data-typing`: it measures the small bubble before the large one is laid out.

## Invariants

- Say (dots → message): skin clip 300 / 27 from the old box, dots into the first letters 240 ms, words 14 ms apart (last one starts ≤ 420 ms) on an `aria-hidden` stage; content with elements rises as a block.
- Enter 420 / 24 out of the lower start corner, only for rows made in the browser. Leave 160 ms, then the gap closes (`glide`), then `onLeft`.
- `GRACE` 50 ms: the text may arrive after `isTyping` ended.
- Only `NEIGHBOURS` rows on each side glide.

## Gotchas

- ui: what the document shows lives in a signal, because a component adopts after the prop changed. Its first value must be computed before the `signal(…)` call: with a function call inside the argument the compiler does not send the signal with the page.
- A server row of a `<For>` whose item changes before the row ran is made anew by the runtime (`dom-v2.ts` `_for`, adopted rows): no growth from dots the server drew in a list. Outside a list it works.

## Tests

- `../tests/typing-presence.browser.test.tsx`; ui `libs/ui/tests/typing-presence.server.test.tsx`; cold first press: ui-docs examples `typing-presence-*`.
- The cut of the skin keeps all four radii: in a grouped conversation the corners differ.
