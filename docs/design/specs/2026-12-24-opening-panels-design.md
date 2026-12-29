# Things that open from a button (2026-12-24)

- Status: slice 1 built (popover, hover card, tooltip, dropdown with submenus, context menu). Slice 2 built: select, date, date range, time, colour, combo box. Slice 3 built: autocomplete, inline select, cell select.
- Code: `libs/cdk/panel-motion` (own CLAUDE.md). Mock and change table: `.artifacts/ui-components/openers` (`TABLE.md`).
- Idea: **a panel is its button, opened.** It starts at the edge of the button, as wide as the button, and runs out to its size. Closing is the way back.

## Panel (`attachPanelMotion`)

- One number, 0 to 1, drives cut, travel (gap + 2 px, 10 px beside a row), light, shadow and everything that goes along. All turn round together, from the place and with the speed they have.
- Open: critically damped, pace 25, looks finished at 200 ms. Close: pace 36, 130 ms.
- Layout is final from the start; only `transform` and `opacity` move, played by the browser. At rest: no inline styles, no layers, no frames.
- The cut (`frames.ts`): four boxes as big as the panel, nested, each pushed in from one corner and cutting with it (`overflow: clip` only while moving), the inside pushed back. No animated `clip-path`: Safari draws the panel again for it on the main thread, every frame; with a busy page the panel stood still while its shadow moved.
- No animation has a `delay`: Safari starts a delayed one from the page's thread. A wait is a part of the keyframes.
- First opening: time counts from the first picture. More than 34 ms lost before it (keyboard called up, slow page) → the way starts again, before anything was seen.
- Nothing drawn → over at once.
- Side: chosen at the opening (up to the first picture) and when the window changes; kept while the content grows or shrinks (`overlay/position.ts`, every popover and tooltip). `shouldFlip="always"` = React Aria.
- Too high for either side: lists scroll inside; date, time and colour panels (`shouldPush`) move over the field, up to 12 px from the edges, and run out of the edge of the field both ways.
- The boxes are put around the panel when the motion is attached, not when it starts: moving the panel later would blur what is focused in it and reset scrolling. Without styles they have no size. Not in the markup: a popover without motion and a server-drawn one stay as they are.
- The cut takes the panel's shadow off: a box behind the panel carries the same shadow while it moves, stretched to the seen part, and fades in last.
- The button stays in sight from start to end, not hidden, not copied. The panel fades in over the first 23 % of the way, out over the last 37 %.
- Closing: everything keeps its last pose until the panel is taken away, then all is released at once.
- Origin = the real side after flipping, from the anchor rectangle: button, field, pointer position, any `getTargetRect`.
- Words wait: when the closed panel shows less than 80 % of the width, the content sits at the moving start edge and comes once there is room.
- Arrow and shared parts lie outside of the opening: a copy of each flies on a layer of its own, the original in the panel is not seen until then.
- Shared parts: same `data-shared` name on an element in the trigger and one in the panel. The big one starts from the small one, which stays where it is. Left out when its way sideways is over 60 px, or something between panel and part cuts its overflow.
- Plain 100 ms fade: reduced motion, anchor gone or out of the window.
- Simply there: `defaultOpen`, drawn open by the server.
- Closing: panel `inert`, focus goes back at the start (`releaseFocus` in `focus/focus-scope.tsx`), opened again on the way it takes focus back.

## Submenu (`drillIn`)

- Beside the parent with a mouse and room: same panel motion, out of the side of the row.
- Coarse pointer, window under 640 px, or no room on either side: in the same panel. The pressed row rises to the top and leads back, other rows go and are inert, the submenu comes from under the row, the panel edge follows. Pace 19 (280 ms), back 23.
- The submenu is as wide as its parent there; longer rows wrap. Dropdown / ContextMenu width: longest row, on a phone up to 12 px from both edges, from `md` on 220 px to 48 % of the window.
- Both menus stay what they are for assistive technology: the submenu is a popover of its own, without a background, on the parent panel.
- A menu with a lower border keeps it while it changes its height: a strip as high as the lower corners moves with the end.
- No opening on hover in this form. Further levels stack: each risen row stays as a step back.
- A choice closes everything in one motion.

## Mark (`attachRowMark`, own module `@rivetjs/cdk/row-mark`)

- One mark for every list: menu, Select, ComboBox, Autocomplete, ListBox, Command, FileTree. Selector of the rows = option `rows`.
- One `::before` on the list, behind the rows (own stacking). Place, size, corners read from the row, height = the row's all the way.
- From where it is now, one row away at most, 120 ms `cubic-bezier(.12,.75,.25,1)`, first picture 16 ms in. Transform only.
- Stays over separators, gaps, headers; goes when the pointer leaves the list and over a disabled row. Stays on a row whose submenu is open (`aria-haspopup`).
- List changed under a still pointer: stays under a row that did not move, else gone until the pointer moves.
- Keys put it away; the focus ring of the row is there at once. A finger does not call it.

## Tooltip (`attachTooltipMotion`)

- Alone: 6 px from the button, 140 ms; out 120 ms.
- Another one takes over (same side, in line, under 320 px away): one box slides and changes size, pace 34 (160 ms). Old words out 70 ms; new words in 150 ms after 50 ms, 8 px from the side it moves to.
- Two elements for the page, one for the eye: a layer with the colour lies behind the new transparent tooltip, both in the same boxes as a panel, cut to the seen part.

## Value (`attachValueMotion`, own module `@rivetjs/cdk/value-motion`)

- Select: the list is a panel like the others; the chosen value changes inside the field while the panel goes back. Nothing flies from the row into the field (mock had it): the pressed part never hides or changes, no flying copy.
- Text by `swapText`: 110 ms out, from 90 ms on 160 ms in, half a line up. Letters both start with and unchanged digits stay.
- Autocomplete, InlineSelect, CellSelect: the same panel and value. Tags with something to press in them change at once.
- Value with a picture: comes as a whole, the old one goes as a copy.
- Date fields: panel out of the whole field, not the icon. Every part (day, month, year) changes for itself, only when it differs; a part with the focus at once (typing).
- Time: panel out of the whole field, under it. The drums change the field while they turn, so its parts change at once.
- Colour: out of the whole trigger, not the chip alone: the text beside the chip is pressed too and must not be covered.
- Combo box: the value is an input, its text changes at once. Letters typed on the way open, filter, close and open again without waiting.
- Field holds the new value from the first moment. Loaded at the first touch, not before.

## Any style

- Script knows no size, font, padding, radius, colour: read from the elements at the start of a motion and again when something changes. Rest `opacity` / `transform` of moved parts is kept. CSS `zoom`: window rectangles ÷ scale.
- A trigger that is smaller while it is pressed is measured as at rest.
- Checked with 15 styles: `libs/cdk/tests/panel-motion-styles.browser.test.tsx`, `row-mark.browser.test.tsx`.

## API

- cdk: `Popover motion`, `Tooltip motion`, `Menu rowMark`, `SubmenuTrigger drillIn`, `SelectValue motion`. Not given → as before, 0 bytes. The element carries `data-motion`: CSS animations belong under `:not([data-motion])`.
- ui: on by default, off with `isAnimated={false}` on `Popover.Content`, `HoverCard.Content`, `Tooltip.Content`, `Dropdown.Popover` / `Dropdown.Menu`, `ContextMenu.Popover` (submenus follow), `Select` (all) / `Select.Popover` (panel), `DatePicker.Popover`, `DateRangePicker.Popover` (panel and parts of the field), `TimePicker.Popover`, `ColorPicker.Popover`, `ComboBox`, `Autocomplete`, `InlineSelect`, `CellSelect` (all) / their `.Popover` (panel). Off = the CSS fade from before.

## Sizes

- Menu: padding 6 → 4, rows 18 → 20 (panel 24), side padding of a row 10 → 12.
- Hover card: radius 16 → 24.
- Date and time fields of the pickers, combo box input, autocomplete field under `(pointer: coarse)`: 36 → 44; the small buttons in date and time fields, and the colour trigger, can be hit on 44 × 44.
- Time panel stands under the field with the same end (was under the button); corners of its inner parts = corner − padding.
- Select field under `(pointer: coarse)`: 36 → 44 (compact 32 → 40), as its options.
- Menu row under `(pointer: coarse)`: 36 → 44, background while pressed.
