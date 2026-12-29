# Fields with several choices (2026-12-29)

ComboBox, Select, Autocomplete with `selectionMode="multiple"`. User rulings: tags inside the field, room to type always reachable, **a field never gets higher because of what is chosen**, real morphs, replaceable parts, own renderers. Mock approved 2026-12-29.

## Behaviour

- One line. Newest tags stay in sight, older ones fold into `+N` at the start.
- CSS alone decides what folds (first picture is right without a script): items wrap backwards below a clipped line, every item brings the counter that is right when it is the newest folded one.
- ComboBox: the input is part of the same line, takes all free room, never under `--combo-box-typing-width` (4.5rem).
- Counter pressed → list with nothing but what is chosen + title with *Show all*. A row taken out there stays until the list closes or all are shown.
- Keys (`utils/selected-tags/keys.ts`, one for the three fields; the focus never leaves the field): Backspace in an empty input marks the newest tag, the second takes it out. ArrowLeft with the caret before the words walks to older tags and, past the last one with room, to the counter; ArrowRight walks back; Delete takes the marked one out; Enter on the counter opens what is chosen; Escape, any other key, blur let the mark go. Held-down key never takes tags. RTL: arrows change places.
- After a tag in the middle is gone the next newer one is marked. Marks and removals are announced (announcer loaded with the first such key).
- *Show all* (`title-keys.ts`, `clientEvent` on the window: before the list and before the Tab listener of the focus scope, only while the title is there): ArrowUp from the first row or Tab from any row → button; ArrowDown, Tab, Escape → back; pressed → focus returns to the row or input. The field keeps its ring (`data-focus-in-list` on its input), the row gives its ring to the button.
- Select, Autocomplete: same keys on the closed trigger. Select with a clear button: Backspace = one tag, Delete with nothing marked = clear all.
- Select: tags have no cross (the field is one button). Autocomplete, ComboBox: cross.

## Uses

| # | Use | How |
| --- | --- | --- |
| 1 | shortest | `<ComboBox.Tags />` before the input; bare `<Select.Value />` / `<Autocomplete.Value />` |
| 2 | another order, one part left out | `<X.Tag>` with `TagText`, `TagRemove` as children |
| 3 | only the counter redrawn | `renderCount={(count) => <X.TagsCount>{count.hidden()} more</X.TagsCount>}` |
| 4 | picture in some tags | function child, `tag.value()` = the app's item |
| 5 | other words | `labels={{ remove, chosen, showAll, marked, removed, showChosen }}` |
| 6 | own element for the cross | `tag.remove()` on it |
| 7 | state deep inside | `useSelectedTag()`, `useSelectedTagsCount()` |
| 8 | text instead of tags | function child of `Value` (`selectedText()`), `ComboBox.Value` outside of the field |
| 9 | own look | `class` on every part; `--selected-tags-{height,gap,radius}`, `--selected-tags-count-width` on the field or above |

## Who writes the DOM

| Element | Text | Style | App's own content | Missing |
| --- | --- | --- | --- | --- |
| tag words | app / ours | cdk: opacity while folding | stays | no fade |
| tag, body | – | cdk: translate, clip, only while moving | moves with it | that tag stands still |
| counter number (`data-fold-number`, only on our default) | app's binding; cdk rolls it and gives the text node back | cdk | nothing written inside | counter just changes |

## Changes

| From → to | Stays | Leaves | Comes | Interrupted |
| --- | --- | --- | --- | --- |
| option chosen | older tags | – | tag opens where one types, pushes the input | goes on from its place and speed |
| typed words chosen | the words, on their pixels | – | tag grows around them, the input waits behind | same |
| no room | newest | oldest narrows into the counter, words out in 90 ms | number | same |
| one more folded | counter | next tag narrows into it | digit rolls | same |
| tag taken out | the rest | closes up between its neighbours | folded ones grow out of the counter | same |

All edges share one curve (360 ms, `cubic-bezier(.22, 1, .36, 1)`, additive): tags cannot run into each other in any frame.

## Where

- `libs/cdk/list-motion/fold.ts` motion; `libs/cdk/state/combobox.ts` `onlyKeys`, `showComboChosen`, `showComboAll`.
- `libs/ui/src/utils/selected-tags/` parts (internal, exported through the three fields); `libs/ui/styles/components/selected-tags.css`.
- Tests: `fold-motion.browser.test.tsx`, `libs/ui/tests/selected-tags.test.tsx`, steps of the examples `combo-box-multiple-selection`, `combo-box-custom-tags`, `select-custom-tags`.
