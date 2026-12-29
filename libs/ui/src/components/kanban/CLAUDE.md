# libs/ui/src/components/kanban

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/kanban`: a board of columns with cards that are moved by pointer, touch or keyboard, and can be selected. Rivet's own component. Drag and drop = `@rivetjs/cdk/drag-drop`: board = `DropListGroup`, card list = `DropList` (`data` = column id), card = `Drag` (`data` = card key).

## Files

| File                  | What                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------- |
| `root.tsx`            | `Kanban`: props, keyboard moves on / off, hidden instructions. Start here             |
| `column.tsx`          | Column, ColumnHeader, Indicator, Title, Count, Actions, Body, ScrollShadow            |
| `card-list.tsx`       | CardList, plain and with `selectionMode`                                              |
| `card.tsx`            | Card, CardContent, DragHandle, DropIndicator                                          |
| `create-kanban.ts`    | `createKanban`: the board as one signal of items, `onDropped`, `onCardMove`           |
| `board-events.ts`     | guard of the board: holds handled keys, loads `keyboard.ts` on the first one          |
| `keyboard.ts`         | pick up, move, drop, cancel; announcements                                            |
| `grab.ts`             | which card is picked up and from where, kept in attributes; finds cards               |
| `list-events.ts`      | guard of a selectable list: loads `selection.ts` on the first event, replays the rest |
| `list-selection.ts`   | selection state of a list, without items                                              |
| `selection.ts`        | handlers of a selectable list (cdk `grid-list/behaviour`, delegated)                  |
| `lazy.ts`             | loads a module once, and again after a failure                                        |
| `kanban-composer.tsx` | `KanbanComposer`: "add a card" row                                                    |
| `context.ts`          | what the board tells its cards, what a selectable list tells its cards                |
| `messages.ts`         | words                                                                                 |
| `text-of.ts`          | `data` of a card or list as attribute text                                            |

## Markup

```
DropListGroup                  data-size; while a card is picked up: data-kanban-grabbed, -from, -moving
  section Column
    header ColumnHeader > Indicator, h3 Title, Count, Actions
    ColumnBody > ScrollShadow
      CardList                 data-kanban-column; selectable: role=grid, data-collection, data-selection-mode
        Card                   data-kanban-key, data-grabbed; selectable: role=row > [role=gridcell] (display: contents)
          DragHandle, CardContent
        empty state            always in the markup
        DropIndicator          inside DragPlaceholder
  span[hidden] ×2              instructions, only with `onCardMove`
```

## Invariants

- State of a keyboard move lives in attributes, not in signals: a moved card is a new element in another keyed list, found again by `data-kanban-key`.
- Space / Enter pick up and drop, arrows move (Left / Right mirrored in RTL), Escape puts back, lost focus drops in place. The data move is the app's (`onCardMove`).
- `keyboard.ts` and `selection.ts` stay dynamic `import()`s: static cost +2.3 KB / +44 KB gz on every board. Guards call `preventDefault` at once, as the module is not there yet.
- Selection = cdk GridList over the rendered cards (`ListState` without items). It happens on press up; a press moved > 4 px is a drag and never selects.
- With `onCardMove` Enter and all keys of a picked-up card belong to the move; Space selects.
- A card that leaves clears its list's focused key (`onCleanup`), so the list stays tabbable; its key stays selected there.
- Empty state is rendered once; CSS `:has()` shows it while no `.kanban__card` is there, so no script.
- `KanbanComposer` is its own export: as a part it cost +33 KB gz on every board. Focus goes back to its button only when nothing else took it.
- `kanbanKey` keeps its six positional arguments: `kanban-keyboard.test.ts` calls it.

## Tests

- `libs/ui/tests/kanban{-moves,-keyboard,-lazy,.server}.test.*`, `showcase-collections{,.server}.test.tsx`; production pages: ui-docs examples `kanban-*`, `showcase-kanban`.
