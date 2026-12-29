# libs/ui/src/components/prompt-input-queue-reorder

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/prompt-input-queue-reorder`: the list and the row of a `PromptInput` queue that people can put into another order, by dragging or with keys. Rivet-authored, on `@rivetjs/cdk/drag-drop`.

## Markup

| Part | Element                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------ |
| List | cdk `DropList`, `role=list`, `data-slot=prompt-input-queue-list`, `data-reorderable`, `data-axis`                        |
| Item | cdk `Drag`, `role=listitem`, `data-slot=prompt-input-queue-item`, `tabindex=0`, `aria-keyshortcuts`; the whole row drags |

## Invariants

- An entry of its own, and not an option of `Queue.List` or a part of `PromptInput`: a queue that does not reorder ships none of this code. An option would need a dynamic import, whose preload helper alone made every page with a composer about 1.2 KB larger.
- No import from `../prompt-input/`: its classes are written out here, else the variants move into the common chunk of every page with a composer. The styles come with `PromptInput.Queue`.
- The app stores what `onReorder` hands it, and a keyed `For` moves the rows.
- Alt and an arrow key move the focused row by one place, and the focus stays on it. `Queue.Item.Handle` is only a picture.

## Tests

- `libs/ui/tests/prompt-input{,.server}.test.tsx`; Chromium `libs/ui/tests-components/prompt-input-queue-reorder.test.ts`.
