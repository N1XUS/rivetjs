# Shop components (2026-12-24)

Status: mock approved 2026-12-24. All four components and the Shop showcase built, uncommitted. Mock = reference for look, motion, numbers: `.artifacts/ui-components/shop/page.src.html` + `TABLE.md` (local, gitignored). Base rules: `2026-12-23-touch-components-design.md` (layers, `attach<Name>`, gestures, Safari traps), `2026-12-24-finance-components-design.md` (money in minor units).

## Set

| Component | cdk | Slice |
| --- | --- | --- |
| `PriceRange` | `price-range` | 1 |
| `PromoCode` | `promo-code` | 1 |
| `DeliveryPicker` | `delivery-picker` | 2 |
| `OrderTracker` | `order-tracker` | 2 |

## Shared

- cdk = `attach<Name>(element, options) → controller`, parts by `data-*`, options as getters, `press(event)` for a cold gesture, `handle(event)` for the event of the page that came before the code, `destroy()`. ui = markup, words, formats, who holds the state.
- Server markup complete in every state; code comes with the first press / key / focus.
- Money = whole numbers of the smallest unit, `@rivetjs/cdk/money`. No currency, language or shop rule in the library. Words = `labels`.
- Amounts of one moment change from top to bottom, 65 ms apart, digits 26 ms apart.
- `attach` starts from what the markup shows, not from the options: the app may have changed something on a page where nobody has touched anything yet.
- Flat; accent = chosen, grey = quiet; colour never alone. Reduced motion: finger still moves things, no flights.

## PriceRange

- `<PriceRange values | counts min max step value defaultValue onChange onChangeEnd form currency locale count fromName toName labels isDisabled isSilent>`; parts `.Fields`, `.Field end`, `.Symbol`, `.Input`, `.ClearButton`, `.Graph handle`, `.Action`, `.Count`; `usePriceRange()`, `onCountChange`; without children = Fields + Graph. Children of `.Fields` = all of it.
- Value = `[from, to]`, `null` = no limit. End of the scale = no limit: `to` at `max` takes everything dearer too. Both ends included.
- Default `step` = smallest 1 / 2 / 5 × 10ⁿ with 40 steps or fewer.
- User rule: graph = the products, same for every range; only colour follows the handles. Two SVG layers (grey, accent), cut with `clip-path`; paths written only when products or form change. SVG, not canvas: complete from the server.
- Columns ≤ 48, neighbours of a step merged. Hill = density of the columns (kernel 1.1 columns), highest point = full height.
- Forms `hills` → `bars` → `dots` = 0 → 1 → 2 on one spring 150 / 23: hill splits into bars, bars into dots, nothing leaves the screen. Dot = one product, in or out, never half; coloured dots = number on the button. > 24 products in a column → drawn as bars. New products with the same scale: curve bends over, 210 / 27.
- Handles: native `input[type=range]` in each (name, keys, screen reader), step 1 unit so a typed price holds. `cdk/slider` not used: snaps to its step, thumbs cannot stand side by side.
- Close prices: middles 27 px apart, handles beside each other. Same sum in CSS at rest (`--price-from` / `--price-to`) and in `handlePlaces`.
- Finger: ≤ 26 px from a handle takes it, between = both move and keep their distance, beside = tap sends the nearer one. Dragged rests on a step, 320 / 32 with finger speed. Vertical scroll free (`pan-y`).
- Fields: typed holds exactly; decimals only when `step` has them; graph follows after 450 ms of quiet, Enter or leaving. Typed end wins, other end opens when in the way. Empty = no limit. Escape = both ends as before, focus stays, stops there only when it changed something. ArrowUp / Down = one step.
- Button speaks of where the handles go, not what they pass. Nothing in range: "Nothing here. Show the nearest", press opens the range as far as the nearest product. `count` = number from the app.
- Status speaks once, 700 ms after the last change. Form reset opens both ends.
- RTL: graph mirrored as a whole, fields keep the order of the currency's language.

## PromoCode

- `<PromoCode onApply onRemove code answer defaultCode defaultAnswer onStateChange normalize maxLength currency locale name labels isDisabled isSilent>`; parts `.Field` > `.Pill` > (`.Icon`, `.Invite`, `.Input`, `.End` > (`.Apply`, `.Remove`)) + `.Note` (anywhere), `.Offer code`, `.Summary` > `.Line amount oldAmount zeroLabel isTotal`, `.Discount` > (`.DiscountName`, `.DiscountAmount`); `usePromoCode()`; without children = Field.
- States `idle → editing → checking → accepted`. Notes under the field while editing: `refused` (red, `aria-invalid`), `waiting` (amber, not an error), `failed` (no answer came).
- `onApply(code)` → `{ status: "accepted", amount?, label? }`, `{ status: "refused", reason }`, `{ status: "waiting", reason }`, or a promise. Rejected promise = no answer: code stays, can be sent again. One question at a time; answer shown 350 ms after the question at the earliest when it is a promise, at once otherwise; late ones ignored.
- `answer` live: app turns waiting into accepted (and back) by itself; `code` + `answer` = two-way Signals when given.
- Closed pill = the text field itself, transparent over the words: cold tap opens the keyboard of a phone. Letters stay in one place from typing to accepted.
- Accepted = plain text (`data-promo-text`), not a field (user note 2026-12-25: "uses input, why?"): input gets `hidden` (form still gets it), no caret, no ring, no Tab stop; same font, padding, place, so no letter moves. Only control = the x. Server markup the same.
- Hover + pressed: green circle behind the x, stronger ground on Apply (`hover: hover` only). Same in the set: "Any price" and the price fields, days (circle where the chosen one would be), options.
- Pill width per state = CSS; way between = skin cut + end buttons moved, 300 / 30 open, 340 / 36 close. Focus ring hidden while the edge is cut.
- Accepted: tick in the tag's place, row slides out from under the pill at 80 ms, row's amount and the lines below from 145 ms on.
- `onRemove`: gone at once; rejected promise brings it back with a reason.
- Enter asks, never sends the form around it. Form carries the text in the field under `name`.
- Default `normalize` = capitals, no spaces, caret kept.
- Focus: accepted → the x, ring for the keyboard only, phone keyboard goes; keyboard remove → field, stays closed; taken back by the app → field when the keyboard was on the x.

## DeliveryPicker

- `<DeliveryPicker ways value defaultValue onChange onChangeEnd goal spent isFree currency locale name labels isDisabled isSilent>`; `labels.closed`, `labels.said`, `formatDay`; parts `.Goal` (`.GoalText`, `.GoalBar`), `.Ways`, `.Days` > `.Day day` (`.DayPrice`, `.DayWeekday`, `.DayNumber`), `.Options` > `.Option option` (`.OptionName`, `.OptionDetail`), `.Summary` (`.Chosen`, `.Cost`); `useDeliveryPicker()`; without children = all that have something to show.
- Data: way = `{ id, label, days, options? }`, day = `{ date, price, isClosed?, full? }`, option = `{ id, label, detail?, extra? }` (time or place). Value = `{ way, date, option }`.
- `deliveryView(plan, value, words)` = everything on the page; first result = server markup, `attach` writes differences. App's bill uses the same `deliveryPrice`.
- Dates = calendar days, formatted in UTC; no time zone question.
- Days + options = native radios, invisible over the whole target: names, arrow keys, forms, first press of a cold page. RTL arrows go where they point.
- Closed = `isClosed`, all options taken, or way without that day: dash, not chosen. No open day at all: nothing chosen, no circle.
- Radios take `defaultChecked`, the module writes `checked`: a row that wakes up inside a bare `click` must not take the choice back.
- Circle 380 / 34 = round window over a second layer of dates that goes the other way: white exactly where the circle covers, transforms only (animated `clip-path` stood still in Safari while script ran). Ring around the option same spring, straight line over rows too (`pairValue`).
- Columns 240 / 26, free day = no column; paid = 15 to 92 % of the well, share of the dearest day of all ways.
- ≤ 7 days: slide chooses, closed days jumped, cancel goes back. > 7: list scrolls, scroll never chooses, mouse pulls, 6.5 days wide so half a day shows there is more; chosen one + neighbour kept in sight.
- Wish kept per way: option comes back on the next day that has it.
- Free: goal bar at once, 360 ms later the columns, 40 ms from day to day; nothing of a day changes before its turn (old column 180 ms out, price green 90 ms later); old price 240 ms after its column left; extras of options stay paid.
- Way change: words of all options change in one layout, new ones come 30 ms apart. Rows = what the chosen way needs (user note 2026-12-25: empty area under two times when the other way had four places). Reasons: the way changes by a press at the top, far from what moves; an empty area is seen all the time, the move 300 ms once. Days never change the rows.
- Height: options that go fade 110 ms, then the room closes; more rows = room first, options from 110 ms on. A name that takes a line more or less: name and detail glide to their new places in the tile. Height of a tile + missing room (`margin-bottom`) on one pair of springs 320 / 32, layout like the list of `glide`: summary, edge of the card, page go along. Turns back from where it is. The sentence at the end does the same when it takes one line more or less. Columns stay as many as the way with the most needs, so tiles keep their width.
- All days of each way same price: no columns.
- Chosen day or option gone from `ways`: replaced, `onChange` + `onChangeEnd` tell.
- Status 700 ms after the last choice; goal reached 100 ms.

## OrderTracker

- `<OrderTracker steps step status title detail window promised notes timeZone formatTime locale>`; parts `.Header level` > (`.Title`, `.Detail`), `.Road` (children = pictures or `.Parcel`, `stops` = draws a stop) > `.Stop index` > `.StopLabel`, `.Window`, `.Notes count` (children = draws a place) > `.Note note` > (`.NoteTime`, `.NoteText`); without children = all. Hook `useOrderTracker()` = state of a function child.
- Own content: cdk writes words only into our pieces (`data-order-*`); own stop turns on with the tile (`isReached()`), own note keeps its photo while it moves down (found by `note.id`).
- `step` = last stop reached, `null` before the first; last = delivered unless `status="failed"`. `status` `onTime` / `late` / `failed`. Labels may change on the way ("Home" → "Shop").
- `orderView(state)` = everything on the page. No clock, no request inside. Page opened in the middle: complete from the server, no replay, no script.
- Tile rides 70 / 15, line fills behind it, stop turns on when the tile is there (`aria-current` at once). Back works too.
- Parcel: `open` → `packed` = two halves of a lid close (CSS, `--motion-enter-*`); `delivered` = opens 560 ms after the news while riding, then tick.
- Window: axis = `promised` + 20 % before, 30 % after; grows only when the window leaves it. Cut 170 / 26, never shorter than high. ≤ 1 h solid accent; late / failed amber + words.
- Marks every 1 / 2 / 3 / 6 h or day, ≤ 6, none under the round ends.
- Room: road < 360 px with 5–6 stops, or < 300 px with a word > 7 letters → only the current word seen, others for the screen reader; axis < 300 px with 6 marks → every second mark.
- Times: `Intl` with required `timeZone`; narrow and no-break spaces → plain (ICU versions differ between server and browser).
- Notes: rows fixed (`count`, 3), notes move through them, new one slides in on top.
- The colour of `late` / `failed` comes with the new words, the old ones leave in their own.
- Words with a number first: `dir="auto"`, so "12 to 17" reads the same in a right-to-left page.
- Status line once, 400 ms after the last change, title + detail.
- Actions (neighbour, new day) = the app's own children.

## Shop showcase

- `showcase-shop`: Find (PriceRange, products) → Bag (NumberStepper, DeliveryPicker, PromoCode, total) → Order (OrderTracker follows the chosen day, option, way). Phone = three views, wide = side by side.
- `order-tracker-pill`: tracker inside `LivePill`, small = title + time left. Next step on the closed pill: width on its spring (`scenes` follows a change of size, also halfway), title `TextSwap status`, time `TextSwap roll`, icon `swapIcons` of LivePill.
