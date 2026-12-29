# app-shell

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

- Rivet-authored (no upstream): the moving side of a frame with menu, bar, page and a panel on the other side. Spec `docs/design/specs/2026-12-27-app-shell-design.md`. Used by `AppLayout`, `Sidebar`, `Navbar`, `Aside` of `@rivetjs/ui`, which import it at the first touch.
- `attachAppShell(root, options) → { isOpen, isOver, setOpen, toggle, take, update, destroy }`. `take(event)`: a press or key that came before the module did goes to the edge it was on, any other press to the fingers, a `scroll` to the bar (`strip.catchUp`: page already further down → the bar leaves softly). `createBox(document, kind)`: a round shape of three pieces that gets wider without squeezing its ends.

## Who does what

- **The stylesheet lays out every state**, at once and finally: open, icons, hidden, links on top, phone, each look. No node ever moves in the document. Without this module everything works, changes are immediate.
- **This module plays the way** from the old layout to the new one (`film.ts`): transform and opacity as sampled springs in browser animations; a card or chart with a ground of its own also gets its real width in every picture (`resized.ts`), or its border and words would be squeezed. `draw(put)` tells where a part STANDS for the present values; the film writes the difference to the laid-out picture, so the last frame cannot differ from the stylesheet. At rest: no inline style, no frame.
- State = attributes of the root, written by the app or by us: `data-open`, `data-aside` (beside the page), `data-phone-open`, `data-phone-aside` (over it), `data-links`, `data-collapsible`, `data-side`, `data-variant`, `data-size`. `watch.ts` plays any change of them.
- Widths: menu over the page below 768 px of the ROOT, the other panel below 932 (`sizes.ts`, the same numbers in the container queries of the ui stylesheet: change both).
- Below 768 an open panel takes the page (inert, scroll locked). Between 768 and 932 the other panel is a card, the page stays in use, Escape in the shell shuts it.
- The click on a trigger belongs to the app: it calls `toggle` or writes the attribute.

## Files

| File | Job |
| --- | --- |
| `attach.ts` | wiring and the order of things, nothing else |
| `state.ts`, `sizes.ts`, `watch.ts` | how the shell stands, its widths, changes made by the app. `dir` is watched on the shell and on everything around it: another direction is taken at once, without a way (`turnRound` in `attach.ts`) |
| `page-turn.ts` | another page: its content arrives (240 ms, 10 px) from the side its row lies on. Told by a new `aria-current` row together with new elements or another first heading, also when the content comes later; a row alone (headings of a page) turns nothing. `data-shell-page="still"` = the app does it itself. `sticky` children stand still |
| `track.ts`, `film.ts`, `stage.ts` | a value with a spring, frames of all parts, from one layout to the next (`play`, `scrub` for a finger, `jump`); `isHeld` between `scrub` and its release: a new size of the same width (first word of the `ResizeObserver`, address bar of Safari) must not `jump` then |
| `followed.ts`, `follow.ts` | parts with `data-shell-follow="x y width height"` (or `size`: a real width) go from their old box to the new one; `data-shell-cut="2"` = pixels clipped at either end, not scaled (transform origin at the cut). Every direct child of the bar follows along x without a mark |
| `shifted.ts` | what changes its place INSIDE the page when the page gets another width (end of a row, a centred block): found at the start of a way (`leave`: the page is laid out once more at its old width), in sight only, at most 400 elements, let go at rest; an app marks nothing. Inline text, `fixed` and elements with their own transform are left alone |
| `resized.ts`, `grounds.ts` | a real width held by `min-width` + `max-width` with the margin making up for it, so neighbours stay; what has a ground (color, border, shadow, picture) and is seen as a box, up to 1,500 elements in it. `film.loosen()` gives the widths back BEFORE anything reads the layout |
| `box.ts`, `places.ts` | round boxes, rectangles in the coordinates of the root |
| `ends.ts` | what stands at the end of a row (chip, number, arrow) goes with the edge of the menu, but only up to the name before it, and is gone before the edge comes over it. Gaps are measured while the menu is open and at rest; shut, the narrow layout has it at the end of the whole way (`placeOfEnd` in `fades.ts`) |
| `panels.ts`, `fades.ts` | `data-moving` on a panel until it is there (a panel without `data-shell-follow`, like `Navbar.Content`, counts as leaving when it was seen until now); what gets clear or pale (`data-shell-fade`); on a phone also every direct child of the bar except the corner of the panel (`data-shell-corner`), same ends as the stylesheet; the name of the app next to `data-shell-title` (`givenNames`): gone after 14 to 35 px of scroll (`givenAt`, twin of the keyframes `navbar-name`), back while the menu of a phone is open |
| `marks.ts`, `branches.ts` | mark of the current row and of the hovered one; pages of a row unfold (a branch with `data-flyout` belongs to the flyout, `branches.ts` leaves it alone) |
| `flight.ts`, `pieces.ts`, `icons.ts`, `ghosts.ts` | links between menu and bar: `flight.ts` = one after another (`wait` of the followed values), page pale; `pieces.ts` = what is inside a link goes to its other place, the list cuts off only what is below its end meanwhile, the button of the menu comes last, when the logo has left its place; `icons.ts` = an icon keeps its distance to the words while it fades; `ghosts.ts` = pictures (`data-shell-ghost`) of what has no place any more |
| `aside-turn.ts` | another heading in `data-shell-aside-inner` (numbers do not count) lets its content arrive; `data-shell-aside="still"` = off |
| `scrollbar.ts` | one bar (`data-shell-scrollbar`) for menu, page and side panel, over the content; mouse only, gone before anything moves; leaves only when a panel itself goes elsewhere (`placesOf`), not for a mark that travels |
| `edge.ts`, `fingers.ts`, `glance.ts` | pulled edge (hand, keys, double click; `aria-value*` written on focus and after each change), finger on a phone, a look at a hidden menu |
| `strip.ts` | the bar on a scroll: `data-when-scrolled` = `stay`, `hide`, `float`, `dock` on the bar itself; its ground and links on top go along |
| `more.ts`, `flyout.ts`, `flyout-panel.ts`, `flyout-way.ts`, `heading.ts` | links without room, pages that open beside an icon, their way out of the row and back (numbers of `panel-motion/cut.ts`, the same as every dropdown), where the pointer is heading. A row without pages: only `onName(item, name)`, the page shows a tooltip |
| `cover.ts` | keys, scroll lock, focus while a panel lies over the page; `noteDistance` writes `--shell-away`, the room above the shell (a banner), so the panel is as tall as the window |
| `look.ts` | another `data-variant`: `data-changing-look` on the root while colours, corners, shadows go over (stylesheet, 280 ms), calm spring for the places, ends of the rows stay on their line |
| `windows.ts` | `data-shell-window` on a group a narrow menu has no room for: its end goes with the edge of the menu, its content stands still; corners of its only child go along. Its room is given back only at rest: `panels.ts` takes `data-moving` off to read the goals, marks, then `followers.readAgain` notes where the layout of the way has things (`FilmValue.laid`); such a group and what holds it never travel for its own height, only when rows above fold (`Aim`: `here` / `still`); rows below go to their real end |
| `still.ts` | no motion: the person asked the system for it, or the app wrote `data-reduce-motion` on the root; every motion here asks `isStill` |
| `parts.ts` | names of the parts (`data-shell-*`); `data-shell-fade="words"` on a whole group fades it with the names, `marks.ts` gives the mark under one of its rows the same fade; parts; what is words in a row and what stands for it as a picture |

## Gotchas

- A child with `visibility: visible` shows through a hidden parent: write `""` to give visibility back.
- Sticky parts: `layoutIn` counts them from their `top` plus margin (`topOf`), never from `offsetTop`, which grows with the scroll: rows flew in from hundreds of pixels away on a scrolled page (2026-12-27).
- Another look: `look.hasChanged()` runs in the microtask of the `MutationObserver`, before styles are read, else the transitions have no start. What appears in one look only (lines, grounds) is `opacity`, never `display`. All shadows of a ground are lists of one kind, or they do not go over into each other.
- A shut panel gets no `data-moving` when only the look changes (`isWaiting` in `panels.ts`), also when the look keeps it elsewhere (`inset` on a phone: 28 px outside instead of its whole width): it would show at the edge of the screen.
- Anchor positioning counts the transform of its anchor: links on top hang on the free room of the bar, so `data-shell-room` never travels (114 px jump in the first frame, 2026-12-28).
- Gap between two pages of a branch belongs to no row (`rowUnder` gives `undefined`): the grey stays where it was. While the shared grey is out, the nav has `data-aimed` and the rows draw no grey of their own; rows in the flyout always draw theirs.
- An element with a running `translate` animation becomes `offsetParent`: measure through the row. Rows are `position: relative` always.
- `offsetTop` of a sticky bar is where it sticks now, not its place: the way out is its computed `top` plus height.
- Rows of a branch that shuts still have boxes while it moves: ask `isStaying`.
- "More": `tuckLinks` marks links without room, `fillMore` copies them into `data-shell-more-list` when it opens, `pressOriginal` presses the link a copy stands for (keys for another tab stay with the browser); pages fold in the copy only.
- A pull at an edge that ended before the module came is taken whole: `take(pointerdown)`, then the last `pointermove`, then `pointerup` (`edge.follow`, `attachDrag countsWay`).
- `--shell-away` (how far the bar is gone, for panels over the page) is written by `updateCover`.
- While an edge is pulled its value is pinned; everything else follows the edge, not the clock. The hand decides at release.
- A branch in a narrow menu is laid out as `position: fixed` over the flyout; nothing is copied.
- The flyout serves every row of the menu part (header and foot too), not only the links.
- A first child before other content that is empty, `aria-hidden`, an `.avatar` or holds only an icon is the picture of a row, not its words. `sidebar.css` has the same selector: change both.
- What stands behind the names (`data-shell-fade="ends"`, `"count"`, a last icon nobody marked: `endsIn`) goes with the edge of the menu and is clear only over the last 30 % of the way or later (`FROM` in `ends.ts`). It goes no further than the name before it; all ends of one row stop together, or the second would come over the first. A count is two parts: the number fades, the dot below it (`count`) grows out of 8 px to 20. Rotation belongs on the svg inside: the way is a `transform` of the part itself.
- A name in the bar that comes with the menu (`[data-shell-corner][data-name="open"] span`, `namesInBar`) shows only once the parts it takes the place of are gone (`nameAt` starts where `underAt` ends). At rest it has no width in `navbar.css`, so breadcrumbs or a search field start right after the logo; its letters overflow while they fade.
- Several `draw(put)` calls for one element add up in the picture (`film.ts` `takePicture`): a followed part of the bar may fade and travel at once.
- Actions of a row (`.sidebar__menu-action`, `.sidebar__menu-actions`) are out of reach in the narrow menu, not only clear: they lie over the icon.
- What is seen only under the pointer gets `data-shell-fade="hover"`: with a pointer the way leaves it alone (it writes opacity and would show it to everybody: three dots over a count, 2026-12-27), under `(hover: none)` it always stands there and goes like any other end (`waitsForPointer`; before, the count came over it on tablets, 2026-12-28).
- Items follow `x y`, all in them goes along; a child may follow only what it does by itself (a count: `y`).
- Flyout after a click is kept: only leaving and time do not close it. Another row still takes over after `REST` (`moveOn`), else the panel shows pages of a row the pointer has left. On its way to the pages (`heading.ts`) a pointer may cross other rows: they wait `ON_WAY` 200 ms after its last step, and between row and panel (`isPointInSafeArea`) it stays out.
- `flyout.fit()` after `stage.play()`: the ground takes the height of its pages with the spring of the branches. A branch that comes into the page only now stands as it is (`wasThere`), so opening the panel unfolds nothing; `onShow` plays once to note that.
- A branch that shuts is out of the layout, laid at its END (above the row line, its list pushed back by `translate`): the film counts from there. It takes no press meanwhile (`sidebar.css`): its box covers the rows above. What lies in it has no place of its own (`isStaying` in `follow.ts`).
- `panels.ts` watches the panel, its parts and the pieces of its ground (`travellersOf`): in the "cards" look only those pieces travel, and without `data-moving` the names are squeezed to nothing in the first frame.
- Marks lie under the row, or under the whole item when the row is `position: static` (`groundOf` in `marks.ts`): links in a bar whose count stands after the words.
- Flyout with pages stands `RISE` 4 px above its row; heading, rows and corners as in the mock (rows 4 px from the edge, radius of the panel less 4).
- Flyout: `leaving` in `flyout-panel.ts` gives the pages of the row before back at once when another row opens, else two rows lie on each other. `GAP_BESIDE` 12 px beside the menu, `GAP` 8 below the bar. A click on a link with pages leaves them out; on touch the first tap shows them.
- `flyout-way.ts`: the ground is empty and changes its real size; the branch cannot be boxed with it (it stays a child of its row), so it is pushed in and cut by `overflow: clip`, its list pushed back. Turned round at any moment; when it is out, animations and styles are taken off (`main.onfinish = stop`), else `fill: forwards` holds a rounded height. Between two rows with pages the ground slides (`moveOn`).
- Marks count from `inset-inline-start` (a `left` loses against the right edge in RTL). The mark of the open page stays at the icon while its page lies in the flyout; the row in the panel is grey by css.
- Names in a row need no mark: any `span` or `div` directly in a row without `data-shell-fade` counts as words.

## Tests

`libs/cdk/tests/app-shell-{track.test.ts,film,follow,look,shifted,menu,edge,touch,attach,details}`: wait for rest by frames (`getAnimations` empty), never by a fixed pause.
- Loaded fonts are waited for only while `fonts.status === "loading"`: a ready promise resolved in the task that attached the shell and forgot a page change made in it. `watch.forget()` still turns the page: a tap on a phone changes the page and shuts the menu at once.
- The first `ResizeObserver` call and loaded fonts never cut a way short: same width while something plays = `stage.play()` again (`onSize`), a new width = `jump()`. `jump()` calls every part's `rest()`, else a closing branch keeps `data-moving="out"` and stays visible.
- Fades: `menu` / `aside` = open in any way, `menuOver` / `asideOver` = open over the page. The shade and `under-*` use the second pair: with the first, a panel beside the page darkened the whole page for 4 frames at every press.
- An element is carried along an axis it does not follow. Only a followed axis makes up for the way of the follower around it: rows (`y`) once stood at their goal while the phone menu (`x`) slid, so they were gone at the first frame of closing.
