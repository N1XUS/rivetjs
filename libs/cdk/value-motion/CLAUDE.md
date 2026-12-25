# cdk/value-motion

> Keep current: update with every change here. Spec: `docs/design/specs/2026-12-24-opening-panels-design.md` "Value".

- `import { attachValueMotion, type ValueMotion } from "@rivetjs/cdk/value-motion"`: `attachValueMotion(element)` → `{ destroy() }`. `motion` of `SelectValue`; any element that shows a value alone (no padding).
- The element belongs to whoever renders it. A `MutationObserver` sees the change before it is drawn; own writes are taken out with `takeRecords()`.
- Kinds of a value (`look`): `one` text node → `swapText` on the element; `some` (text in plain or `value-item` spans) → `swapText` on a layer of `openStage`; `whole` (pictures, styled parts) → the element comes itself, a copy of the old one goes. Parts that are not drawn (option indicator) do not count.
- A value with something to press in it (tags with a remove button) changes at once: nothing goes away under the pointer.
- An element with the focus (part of a date field that is typed into) changes at once.
- 110 ms out, 90 ms wait, 160 ms in; half a line. Same numbers as the month titles (`../calendar/motion-title.ts`).

Invariants

- What is chosen does not fly from its row into the field (was in the mock; user rule after it: the pressed part never changes, no flying copy).
- No `delay`: `waitInside` turns the wait of `swapText` into a keyframe (Safari starts delayed animations from the page's thread).
- Nothing drawn (happy-dom, hidden), reduced motion → at once.
- ui loads it on demand: `libs/ui/src/utils/value-motion.ts`.

Tests: `../tests/value-motion.browser.test.tsx` (also a Select with panel motion and mark; ten styles), `../tests/date-picker-motion.browser.test.tsx` (date fields, with ui `openFromField`).
