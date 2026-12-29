# cdk/panel-motion

> Keep current: update with every change here. Spec: `docs/design/specs/2026-12-24-opening-panels-design.md`.

- `panel.ts` `attachPanelMotion(panel, source)` → `{ open, close, update, destroy }`. One `springValue` (0..1); `measure()` finds the way (`closedCut`), the `pose` says everything about one moment. `handleOf(panel)` = `finish()` + `followers` for what is laid into a panel.
- `frames.ts` `framesOf(panel)`: the opening. Four boxes + one inside, transforms only; `place()` / `pose()` / `off()`. No animated `clip-path` anywhere: Safari redraws the panel for it on the main thread, every frame (user saw it lag). Boxes made when the motion is attached (before anything in the panel is focused), stay while the panel exists; at rest no style on them = blocks without a size. Only corners that cut are animated (panel under its button: 3). `frontOf` / `copyInto`: arrow and shared parts lie outside of the opening, copies of them fly on a layer with the classes of the panel.
- `drill-in.ts` `drillIn(row, isRootOpen)` → place of the submenu + its motion, or `null` (beside). Pure until `motion` is attached: `SubmenuTrigger` also calls it to know whether a hover opens.
- The mark under rows is a module of its own: `../row-mark`.
- `cut.ts`: `closedCut`, `OPENING` / `CLOSING`, `SEEN` (light), `joined`: the numbers of the way without its boxes, shared by `panel.ts` and the flyout of `app-shell`.
- `tooltip.ts` `attachTooltipMotion(panel, source)`, also `@rivetjs/cdk/panel-motion/tooltip` (for `import()`: the barrel pulled 41 files / 67 KB of menus and popovers with the first hover, this entry 3 / 4.7 KB): the closing tooltip of a document registers itself (`leaving`), the next one takes its box over.
- `glide.ts` `attachGlide(panel)` → `{ move(place), destroy }`: one tooltip over many small things (ui `ActivityGrid`): words at once, box glides by `translate` (`transform` stays with `attachTooltipMotion`), speed kept when the next place comes on the way, > 320 px at once.
- `layers.ts`: shadow layer, borrowed styles, spring pace. `types.ts`: types only, imported by popover / tooltip / menu (no code).

Invariants

- Consumers import types only; a popover without `motion` loads nothing of this.
- At rest nothing is left: inline styles are given back (`borrowStyles`), layers removed. Exception: a drilled-in panel keeps its height.
- A closed panel keeps its last pose until it is unmounted; `destroy()` releases everything at once (released one by one = a flick).
- The trigger is never hidden, moved or copied (user: button blinked under the panel).
- A shared part travels only when its way sideways is ≤ 60 px.
- The boxes let presses through, the panel gets `pointer-events: auto` while it moves: otherwise they cover the button.
- The boxes carry `data-panel-frame`: while they move, the innermost one is the panel's `offsetParent`. `getContainingBlock` (`overlay/position.ts`) climbs out of them to the real container (2026-12-25: `max-height: 0` on a scrolled page otherwise).
- A panel over its anchor (`shouldPush`): `closedCut` opens it around the edge of the anchor, both ways, without a shift.
- `close()` never resolves when the panel is opened again on the way (the exit state would end); `open()` always resolves.
- `value.stop()` before every measurement: running keyframes are ahead of or behind the clock.
- Submenu in the panel and panels lying on a closing one (`followers`): their own boxes, placed on the ground panel, cut like it.
- The panel needs its words in elements: bare text in the panel itself is cut, not moved.
- `data-shared` parts need `overflow: visible` between them and the panel, the panel included.

- Trigger measured at rest (`restRect` in `popover/index.tsx`): buttons shrink while pressed, the panel stood a pixel off and jumped with the next measurement. Rounded to 1/64 px: placement floors, 68.99999 cost a pixel.

Tests: `tests/panel-motion.browser.test.tsx`, `tests/panel-motion-styles.browser.test.tsx` (15 styles: nothing jumps at the end).
- No `delay` on animations (2026-12-24, iPhone Safari with a blocked script): the delayed words of a tooltip hand-over appeared only when the page was free again. Put the wait into the keyframes.
- Nothing drawn (`display: none`, happy-dom) → open / close are over at once (`isDrawn`). happy-dom has a working `animate()` but no layout: a panel that lingered there made `assert.equal(node, null)` print the whole DOM graph (gigabytes).
- Universal (user rule 2026-12-24): no size, padding, font, radius or colour of our styles in the scripts; all read from the elements at the start of a motion and again in `update()`. Rest `opacity` / `transform` of moved parts is multiplied in (muted text, disabled rows). Copies keep the shells of their ancestors (`copyInto(…, within)`). CSS `zoom`: window rectangles ÷ `scaleOf`. A tooltip with a background picture comes on its own instead of sliding.
- Page opacity of panel / tooltip (`lit`) is the end of every fade; `box-sizing: content-box !important` pages: edges subtracted from written width / height; `drillIn.targetRect` is in style pixels (÷ `scaleOf`), so a submenu lies on its parent under `zoom`. Known: the first panel itself is off its button under a root `zoom` (`overlay/position.ts`, as upstream).
- A bordered panel would lose its lower border while a submenu changes its height: `edgeOf` lays a strip with only that border, as high as the lower corners, on the end of the opening (`data-panel-edge`, only when there is a border).
- The first opening counts its time from the first picture (`watchStart`): on an iPhone the focus of a search field holds it back for 70 ms, and the panel jumped to half of its way.
- Styles test compares what is seen (cut by clipping ancestors): during a drill-in the panel is as high as the higher menu and cut.
