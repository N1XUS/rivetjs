# libs/ui/src/components/typing-presence

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/typing-presence`: a message bubble that is three dots first and the message later. Behaviour = `../../../../cdk/typing-presence` (its `CLAUDE.md` has the parts by attribute), this folder has markup and labels. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Markup

```
div[data-slot=typing-presence][data-typing-presence]     data-typing while the dots show
  div[data-typing-skin][aria-hidden]                     the surface
  div[data-typing-content]                               the message
  div[data-typing-dots][role=status]                     three dots; the name says who types
```

## Invariants

- The controller changes `data-typing` first and the signal `shown` follows: it measures the small bubble before the large one is laid out.
- `shown` is a signal that the markup reads, because only such a signal travels with the page. Its first value is computed before the `signal(…)` call: with a function call inside of it the compiler does not send it.
- The controller is told in a microtask, when the new text is in the document.
- In a `ChatMessage` the whole message comes and goes, and its avatar moves along.

## Tests

- `libs/ui/tests/typing-presence{,.server}.test.tsx`; motion `libs/cdk/tests/typing-presence{,-interrupted}.browser.test.tsx`; pages: ui-docs `typing-presence-*`.
