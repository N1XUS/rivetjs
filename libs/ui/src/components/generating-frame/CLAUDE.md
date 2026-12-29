# libs/ui/src/components/generating-frame

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/generating-frame`: a box for a picture, a video or a chart that is still being made. The field is drawn by `generating.ts` of `@rivetjs/cdk/effects`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

```
div[data-slot=generating-frame][data-generating-frame]   data-state="generating" | "done" | "error"
  div[data-slot=generating-frame-content]                the children, inert until the end
  div[data-slot=generating-frame-field][aria-hidden]     the drawing
  div[data-slot=generating-frame-error][role=alert]      icon, text, retry
  div[data-slot=generating-frame-chip]                   progressbar with spinner and text
  span[data-slot=generating-frame-status][role=status]   unseen: says once that it is done
```

## Invariants

- The server draws the box in its final size, with the text and the progressbar.
- A box that is finished from the start has no field and ships no code for it. Once it works again the field appears and then stays. That is why the field with its client effect is a component of its own.
- The drawing starts when the box scrolls into view.
- Progress is a progressbar and no live region: nothing speaks at every step.
- `errorIcon` is live: its conditions stand inside the markup of the error. A component that returns only a condition reads it once.
- When the error leaves with the focus inside, the box takes the focus.

## Tests

- `libs/ui/tests/generating-frame{,-parts,.server}.test.tsx` (first render of both: `generating-frame.markup.ts`); pages: ui-docs `generating-frame-*`.
