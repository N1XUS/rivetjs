# cdk/row-mark

> Keep current: update with every change here. Spec: `docs/design/specs/2026-12-24-opening-panels-design.md` "Mark".

- Import: `import { attachRowMark, type RowMark, type RowMarkController, type RowMarkOptions } from "@rivetjs/cdk/row-mark"`. `attachRowMark(list, { rows? })` → `{ check(), destroy() }`.
- `rows`: selector of the rows, default `[role^="menuitem"], [role="option"]`; a tree passes its own (`[role="row"][data-key]`: rows for drops, loading and an empty tree have no key). `Menu rowMark={attachRowMark}` takes the function as it is.
- `check()`: after rows only got another place (transform, reorder that adds nothing). Added / removed nodes and a new size of the list are noticed.
- Styles: `@apply row-mark` on the list (`libs/ui/styles/utilities/index.css`); the rows drop their hover background under `[data-row-mark]`. Outside of ui: `apps/cdk-docs/content/foundations/row-mark.md`.
- Attach in a `clientEffect` with `when: "interaction"`: nothing to do before the first pointer.
- The list = positioned box, and the one that scrolls (the mark is its `::before`).

Invariants

- One mark for all lists (user 2026-12-24): menu, Select, ComboBox, Autocomplete, ListBox, Command, FileTree. No second version.
- Height = the row's at every moment (user: "for some reason it grows height during move"). Transform only, 120 ms `cubic-bezier(.12,.75,.25,1)`, from where it is now but one row away at most, `currentTime = 16` at once: the first picture is already half on the new row (a spring from the old row felt laggy).
- Over what is no row (separator, gap, header) it stays; goes on `pointerleave` and over a disabled row.
- `aria-expanded` alone keeps nothing on `pointerleave`: tree rows have it too, `aria-haspopup` as well.
- List changed: row in the same place → stays, else hidden until the pointer has other coordinates (browsers send `pointerover` for a still pointer).
- Keys: any key in the list, arrow / page / Home / End / Escape anywhere (combo box: focus is in a field outside). Listens in the capture phase, menus stop the event.
- Imports only `gestures/utils`: nothing of `panel-motion`.

Tests: `../tests/row-mark.browser.test.tsx`; in a tree (folding keeps it, an open folder does not hold it): `../tests/list-motion-tree.browser.test.tsx`.
- Mark hidden because its row went: `top` / `height` = 0 at once (2026-12-25), else the `::before` stays as room to scroll into below the rows. `../list-motion` measures `scrollHeight` without it.
- The glide is added (`composite: "add"`) to what `../list-motion` plays on the same `::before` when the list itself moves.
