# List motion (2026-12-24)

Status: mock approved 2026-12-24 ("Looks good"); slice 1 built (mechanism, `Table`, `DataGrid`). Mock = reference for look, motion, numbers: `.artifacts/ui-components/lists/` (local, gitignored). Base rules: `2026-12-23-touch-components-design.md` (`attach<Name>`, Safari traps).

## Slices

- 1: `@rivetjs/cdk/list-motion`, `Table`, `DataGrid`: sort, unfold, delete, undo, add; plain + virtualized.
- 2: `TagGroup`, `ListBox`, `Select`, `ComboBox`, `Autocomplete` (the list inside; the popup around it belongs to the openers).
- 3: `FileTree`, docs sweep (below).

## Prop that turns motion off

- `isAnimated?: boolean`, default `true`, on the ui component (`Table`, `DataGrid`, `ListBox`, `ComboBox`, `Autocomplete`, `Select`, `TagGroup`, `FileTree`; same name as `BarList`). Same name for every part that moves rows or unfolds.
- cdk: headless, no motion by itself; `beforeRowsChange` on `TableBody` / `DataGrid` + `attachListMotion`.

## Mechanism

- Row owns a place; a place opens or closes. Place `y`, closed part `c`, paleness `f` = one critically damped flight in closed form: `x(t) = to + (a + b t) e^(-w t)`. Linear: rows that touch at the start and at the end touch at every moment, any interruption included.
- `w`: 21 open / close / delete (looks finished at 280 ms), 30 while somebody types, 24 sort, 45 pictures that fade.
- Browser animations: sampled keyframes, 60 per second, `transform` + `opacity` only; no script per frame; one clock per change. Never `clip-path`: Safari draws it in the page's own thread and pulls the transform of the same animation there (seen on the dialog mock, page script blocked). Never `delay`: Safari starts such an animation from the page's thread; waiting is the first keyframe held.
- Closing row is not cut: it stays in the middle of its place, neighbours slide over it. Words gone before the neighbour's words reach them: opacity `1 - c / gone`, `gone = min(h / 1.7, max(0.3 h, 2 × (own empty edge + smallest empty edge of a neighbour)))`, edges measured on the row. Was a fixed 48 px, wrong for other rows (user: universal).
- Row that has grown: the rows below it get the colour of the list and slide off what is new.
- Next change half way: state from the formula at the clock's time, page not asked.
- Sort: rising rows 34 ms apart, 150 at most, on top, from 8 rows away at most; a row that falls far fades in at its new place, a still picture waits at the old one until covered (130 + fade); one step down slides; upside down when more rows come from above.
- Who takes part: rows whose old or new place is inside every box that cuts and inside the window. Others: not read, not styled, not animated. Rows nobody saw start right after (before) their neighbour that is seen.
- Scroll during motion: rows that come into view get the flight of their neighbour.
- Leaving row: own shell after the list, in the same parent (classes, column widths copied), inert, `aria-hidden`, no ids, names, keys. The list's element gets no foreign child.
- Cards: every box around the rows that is drawn (colour, border, shadow). Both edges can move (a popup above its field grows upwards). Two still boxes that cut, one per edge, each with a skin that has the whole look of the card (borders, shadow, corners) and slides. A card in the flow keeps its old height as padding meanwhile, one that floats or is centred only stops cutting. What stands before and after the rows moves along, also in a card of fixed height. Paper under rows that carry the colour of the list, only when rows have no gaps.
- At once: first rows, another page / other data, dropped rows, hidden tab, `isAnimated={false}`. Live data: at most one move in 1.5 s unless pressed. Reduced motion: 140 ms fade, no travel.

## Tags (`list-motion/wrap`)

- Remove: tag shrinks to 0.72 and fades where it is; neighbours 40 ms later, 24 ms apart, five at most. Add: grows after 60 ms.
- Other line: out at one end, in at the other (0.8 of its height), never diagonally. RTL: other way round.
- From one list to another in the same change: flies.
- Below the list: follows, inside the tag group and the cards around it.
- Module 7.0 KB gz, 2.1 on top of the one for rows. Mark `data-wrap-motion`.

## Tree

- Open: places open out of the folder; fold: they close up to it; second press halfway turns. Pressed row and rows above stay. `rowgroup` sections: their rows move, sections stand.
- Drop: at once (`drop` event). Keyboard drop: moves.
- Sizes: row 36 (sm 28, lg 40), finger 44; corners 10 / 12; 8 px before the chevron, 10 after the words; no space between rows, so guide lines run through. Guide line under the chevron's centre: indent column = width of the expand button, no gap between.
- Mock had rows 4 px wider than the tree on both sides; not built: negative margins make a scroll box around the tree scroll sideways. Words stand 2 px further left than before.
- Folder icon: old one fades 120 ms, new one grows from 0.8 (`libs/ui/src/utils/swap-icons.ts`, sees the page, app code knows nothing).
- Mark: every row with a key, files too. Selected, pressed, drop target, focus lie over it.

## Universal (user rule 2026-12-24)

- Nothing of our sizes, fonts, colours, corners in the script; read at every change. Copies = the real elements in a clone of the list.
- Proof: 34 styles × 5 changes × rows / table / tags, picture at rest against first and last moment, pixel by pixel; the same with boxes in `list-motion-styles.browser.test.tsx`.
- Another height of the window ends nothing (address bar, keyboard of a phone), another width does.
- What stands around the card on the page goes with its edge, by measured places (2026-12-25, was: stood still until the end, then jumped).
- Popover that changes its side while its list gets shorter: motion ends at once, rows never cross the field.
- First click of a page: the framework hides the pressed row until the next frame; it leaves like any other row.

## Why not `cdk/flip` or `gestures` `glide`

- `flip`: script per frame, needs boxes of all items before and after, no leaving rows, no new target half way at the speed it has.
- `glide`: spring integrated per element; elements with their own curves drift apart by some px, rows in a table would show gaps.

## Cost

- Loaded on demand: a list whose rows come from `items` / `data` says `data-list-motion` in its markup. Module (10.6 KB gz since every size and look is read from the page, 7.4 before) comes with the component's own code (idle, or the first input if that is earlier), before the held press is played, so the first sort moves. In the HTML and before that: 0 bytes. Static (native) tables and `isAnimated={false}`: 0 bytes, 0 work, always.
- Mark does not depend on whether the prop is live: the server cannot tell (live props are plain values there), and markup has to be the same on both sides. Cost of that: an interactive table with fixed rows loads the module for nothing (open question: the build could prove it).
- Rows written by hand in `Table.Body` (no `items`): off unless `isAnimated`.
