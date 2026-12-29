# libs/ui/src/components/live-pill

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/live-pill`: a small live status that turns from one shape into another. Behaviour + markup contract = `libs/cdk/scenes/CLAUDE.md`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                     | What                                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| `root.tsx`               | `LivePill`: props, scene state, first press                                  |
| `motion.ts`              | start of the cdk and of `swapIcons`, a pull → state                          |
| `part.tsx`               | Part: one shape, `pull`                                                      |
| `scene.tsx`              | Scene (button or link below its content), Item                               |
| `action.tsx`             | Action: button that changes its shape between scenes, own element (`render`) |
| `context.ts`, `index.ts` | `useLivePill`; exports only                                                  |

## Invariants

- Every scene is ordinary markup, laid out as it looks at rest. The server renders all of them and hides the ones that do not show, so the first page is right without a script. From then on the cdk owns `data-scene`, `hidden` and `inert`.
- What changes inside a scene on show: the pill follows its size (`attachScenes`), an icon turns into the next one (`swapIcons`), words and numbers bring their own motion (`TextSwap`, `AnimatedNumber`).
- A scene or a part may come later (`Show`, `For`): it is rendered hidden unless it is its turn, and the cdk brings it in.
- A scene that can be pressed has a real button, or a link, behind its content, so buttons inside it are not nested in a button.
- Read once: `onProgress`, `defaultScene`.

## Tests

- `libs/ui/tests/live-pill{,.server}.test.tsx`; motion `libs/cdk/tests/scenes.browser.test.tsx`; pages: ui-docs `live-pill-*`.
