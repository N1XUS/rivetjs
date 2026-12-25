# Dialogs (2026-12-24)

Status: mock approved 2026-12-24 ("Looks good"); built: slice 1 (`Modal`, `AlertDialog`, `ActionButton`), slices 2 and 3 (`Lightbox`, `Command`, 2026-12-25). Mock = reference for look, motion, numbers: `.artifacts/ui-components/dialogs/` (local, gitignored). Base rules: `2026-12-23-touch-components-design.md` (`attach<Name>`, Safari traps); sliding boxes: `2026-12-24-opening-panels-design.md`.

One idea: a dialog comes out of what was pressed and folds into what it changed.

## Slices

- 1: `@rivetjs/cdk/modal/motion`, `Modal`, `AlertDialog`; waiting; row in, row out.
- 2: `Lightbox` (`@rivetjs/cdk/lightbox/motion`). 3: `Command`. See below.
- Not touched: `Drawer`, `Sheet`, `Toast` (share cdk `Modal`, pass no `motion`).

## API

- ui: `isAnimated?: boolean` (default `true`, read once) on `Modal.Backdrop`, `Modal.Content`, `AlertDialog.Backdrop`. `false` = the CSS fades from before.
- cdk `ModalOverlay`: `motion={attachDialogMotion}` (`@rivetjs/cdk/modal/motion`; unset = 0 bytes, no motion), `origin={() => element}` for a dialog that is opened by code. Attribute `data-motion` on overlay and modal while it is in charge.
- Dialog render prop `close({ into, isRemoved })`:
  - `into`: element, or function asked after the page has changed. The dialog closes onto it; a new row fades in at its own place under the leaving dialog. No copy of it (mock had one).
  - `isRemoved: true`: the element goes too. Place is read in the call, so before or after the change is the same as long as the row is still there.
- `ActionButton`: `status` `idle | pending | done | failed`, `icon`, labels as in `MorphButton`.

## Motion

- One number `k` 0 → 1, critically damped spring: 21 open (looks finished at 280 ms), 28 close (180), 24 height (220), 28 rise.
- Layout final from the start. Four nested boxes cut (`framesOf`), dialog moved only as far as the opening has to go to lie on what was pressed.
- `k` → dialog 0 … 0.23 in, 0.37 … 0 out; words 0.23 … 0.66 in, 0.87 … 0.4 out; shadow 0.37 … 1; dimmed page all the way.
- Turned round: value and speed go on, the difference between what is seen and the other direction's curve fades over the way that is left.
- Corner: of what was pressed (8 at least, never more than the dialog's own); a line: 0.6 of the dialog's own; never less than a third of it. Each of the four corners by itself.
- `data-shared` on a part of both: dialog starts where that part is, only when the way is under 60 px.
- Dimmed page = layer of its own before the overlay, while something moves: opacity on the overlay would dim the dialog too. Handed back in one frame at rest.
- Closed: last moment stays until the overlay is unmounted, then all layers go in the same task.
- Height of an open dialog: `ResizeObserver`; change of 8 px or more, alone (100 ms), not from the window or the keyboard → old height slides to the new one, parts below go along.
- Another window width on the way: over, at once.
- No place to come from (code, gone, off screen): 8 px + fade.
- Reduced motion: 100 ms fade.
- Simply there: `defaultOpen`, drawn by the server.
- `into` function that finds nothing yet: asked once more a microtask later (list drawn after the call); still nothing → closes to what was pressed.
- Dialog without layout (`display: none`, happy-dom): no motion, closes at once.
- App's own CSS animation, transition or `--rv-motion-spring` on overlay, modal or dialog wins: `data-motion` goes away, CSS does it, also the way out.

## While something moves

- Dialog is `position: absolute` at its place, modal keeps its height, a scrolling overlay does not scroll. Given back at rest.
- Boxes at rest: `display: contents`, so `margin: auto`, `height: 100%`, `max-height: 100%` of the dialog work as before.
- Boxes go in once, before the dialog takes focus.
- Closing: overlay `inert`, focus back at once (`releaseFocus`); opened again, both come back.

## Universal (user rule 2026-12-24)

- No size, font, padding, corner, colour of ours in the script; all read from the elements at the start of every way.
- Rects = pixels of the window; written = pixels of the overlay: divided by `scaleOf(overlay)` (`zoom`, scaled parents). Written in 1/64 px: rounded down, last word breaks.
- Held dialog: paddings as computed (percent), own grid lines and `translate` off, `!important` (Tailwind `!` classes win over inline otherwise). Animated properties never important: that would beat the animation.
- Parts with `display: contents` count as what is in them. Own `transform` of a part stays while the height changes.
- Dialog itself rotated, scaled or zoomed: left to CSS (`data-motion` goes away).
- Does not hold: what sticks out of the dialog (close button on its edge) and `filter: drop-shadow` are cut until rest; pseudo-elements of the overlay are not dimmed along.
- Tests: "whatever it looks like" (16 styles: first moment = what was pressed, last = rest, for every element and line of text).

## Traps

- Safari's own bars (status, toolbar) take the page's dimming in one step, about 0.3 s late, both ways. Same with the CSS fades from before.
- Animated `clip-path`: Safari draws every step in the page's thread. Only transforms and opacity.
- A dialog rendered in the row it deletes goes with the row, at once. Put it beside the list, with `origin`.
- Waiting: `isDismissable={false}`, `isKeyboardDismissDisabled`, Cancel disabled; the button is `aria-disabled`, keeps focus.

## Lightbox

- ui `isAnimated` (default `true`), cdk `motion={lightboxMotion}`, `origin={(index) => element}`. Default origin: `<img>` with the slide's address.
- Opening 300 ms (pace 20), closing 240 (24), landing fade 90. Pressed picture stays; the slide's own small picture lies on it and grows, its cut opens.
- Large picture: asked for on open, decoded, laid over at rest in 200 ms, then the neighbours. Interrupted: small one stays. Slow: circle beside the counter after 500 ms. Failed: small one + mark, tried again on return.
- Pages: 1:1 from 8 px, spring with the speed of the finger, can be caught, resists at the end. Turn at 40 % / 200 px with the throw.
- Buttons, keys, thumbnails: short way, chosen by the user 2026-12-25 over the whole page. At most 160 px, 420 ms, one picture out (100 ms) before the next comes in (66 ms later, 117 ms). Wide Mac screen: 27 px per frame at most, was 300.
- Pull: page gets lighter with it, closes past 110 px with the throw, from the finger into the small one. Kept open by the app: springs back.
- Closing: into the picture shown now, scrolled into view first, focus there (a button without the picture that opened it gets the focus back instead). Page light goes one way, all layers go in one task.
- Another small picture pressed while closing: opens that one. No small one / out of sight: fade.

## Command

- ui `isAnimated` on `Command.Backdrop` (default `true`, read once). `attachDialogMotion` with paces 26 / 36 (200 / 130 ms).
- Opened with a key: overlay fades 90 ms in and out, no travel.
- Icon of the field = `data-shared="search"`, partner in the trigger is marked by the app.
- Typing: rows that stay move, others close, edge of the panel and footer follow (`list-motion`, 200 ms, turns). First hit marked at once by the row itself, `row-mark` only for the pointer. Not while the palette opens or closes.
- Empty groups hidden, separators hidden while something is typed.
- Field has the focus when the palette is in the page: `focusSafely` waits for CSS transitions after a click without a pointer (Enter on the trigger), first letters were lost.
- Row mark of a row that went left scroll room behind (`row-mark`, `list-motion` `scrollHeightOf`): footer jumped.
- `Menu beforeRowsChange` (cdk) is new for this.
