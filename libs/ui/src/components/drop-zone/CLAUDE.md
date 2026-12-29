# DropZone

An area for files that are dropped, pasted or picked, and the rows for them. The app holds the files.

## Files

| File | What |
| --- | --- |
| `drop-zone.tsx` | wrapper, area, its texts and icon, hidden input, the button that opens the file picker |
| `file-list.tsx` | the list, one row per file, its icon, progress and buttons |
| `index.ts` | `DropZone.*`, exports only |

## Markup

| Part | Element |
| --- | --- |
| Root | `div[data-slot=drop-zone][data-drop-zone]`, or yours through `render` |
| Area | cdk `DropZone`, `[data-slot=drop-zone-area]` |
| Input | `input[type=file][data-drop-zone-input][hidden]` |
| Trigger | our `Button`, `[data-slot=drop-zone-trigger]` |
| FileList, FileItem | `ul[data-slot=drop-zone-file-list]`, `li[data-slot=drop-zone-file-item][data-status]` |

## Invariants

- The trigger finds its input through the nearest `[data-drop-zone]`. It empties the input first, so the same file can be picked twice in a row.
- `accept` holds for the picker only, dropped files are not checked against it.

## Tests

- `libs/ui/tests/drop-zone{,.server}.test.tsx`, `given-to-parts.test.tsx` (class as a function); pages: ui-docs `drop-zone-*`.
