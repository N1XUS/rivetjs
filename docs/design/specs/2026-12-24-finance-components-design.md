# Finance components (2026-12-24)

Status: mock approved by the user 2026-12-24 ("Delegate implementation of both sets"); in build. Mock = reference for look, motion, numbers: `.artifacts/ui-components/finance/page.src.html`, `page.js` (local, gitignored).

## Goals

- 10 components in `@rivetjs/ui`, behaviour in `@rivetjs/cdk`, light + dark, 320 px and up, RTL, reduced motion
- Slice 1: `AmountInput`, `CurrencySwap`, `PaymentCard`, `SplitBill`, `TransactionRow`
- Slice 2: `MoneyPots`, `CashflowLine`, `CandleChart`, `PriceTicker`, `OrderBook`; showcase `finance` uses the set
- The library sends no money and fetches no rates: callbacks of the app do (promises)
- 0 JS before the first touch, except what draws live data (rate countdown, tickers), and that only while visible

## Money (`@rivetjs/cdk/money`)

- Amounts are integers in minor units (cents); decimals come from the currency (`JPY` 0, `EUR` 2, `KWD` 3)
- `currencyDigits`, `formatMoney(minor, { locale, currency })`, `splitMinor(total, weights)` (largest remainder: the parts always add up), `convertMinor(minor, rate, from, to)`, `typeAmount(text, key)`, `readAmount(text)` (comma or dot), `formatTyped(text)`
- Typed text = canonical string (`"1234.5"`, dot, no groups); shown text = locale (`1.234,5 €`)
- Narrow currency symbol, place and separators from `Intl`; same function on server and client

## Digit roller (decision)

- Compared: `rollNumber` (cdk `text-transition`, used by `AnimatedNumber`), geared digits of `ruler-slider`, `NumberValue` (no motion)
- Extended `rollNumber`, no new roller: it already has identity by place, one text node with the final text, the stage, reduced motion, interruption with speed
- New options: `motion: "step"` (straight to the next digit instead of through the ones between), `delay`, `stagger` (ms from one changed digit to the next, left to right), `align: "start"` (places counted from the left: a typed number)
- `AnimatedNumber` gets `motion`, `delay`, `stagger`
- Geared digits stay with the ruler: they follow a position, not a value
- Cascade: 26 ms per digit, 65 ms per related number, total first; 0 while a finger drags

## Rules for the set

- Behaviour contract and gesture rules = `2026-12-23-touch-components-design.md`
- Flat: no sheen, no inner glow, no gradients (mock had both on the card)
- Releases and swaps: sampled springs as browser animations; positions as strings the server can write too (`cqi`, `%`), so no measuring at start and no work on resize
- One element never has both an animated `scale` and a script-set `transform`
- Actions that can fail: waiting (at least 450 to 600 ms, or it flashes), success, failure with a reason, one live region

## Slice 1

- `AmountInput` (cdk `amount-input`)
  - `value` / `defaultValue` / `onChange` minor units, `currency`, `locale`, `balance`, `onSend(amount): Promise`, `closeAfter` 4200 ms, `showKeypad`, `name`, `labels`
  - Parts `.Value` > `.Field`, `.Note`, `.Aside` (own, away while sending), `.Keypad keys` > `.Key value`, `.Result`, `.Submit done` > `.Done`; `useAmountInput()`. Children without a part of ours = above the number, with one = the whole layout
  - Real text input under the number (`inputmode="none"` with the keypad): name, paste, keys, forms
  - Keys count when the finger lifts; more than 12 px of travel or a scroll drops the press; two thumbs; hold delete repeats (420 ms, then 70 ms)
  - Press on the balance takes all of it; more than the balance: red, reason, cannot be sent
  - Send: button closes to a circle, waits, rises green with a tick, balance rolls, Done fills and closes. Failed: the button opens again as "Try again", the amount stays, the reason stands in the note
  - Done waits on a moved mouse, keyboard focus, a hidden tab; never closes itself with reduced motion
- `CurrencySwap` (cdk `currency-swap`)
  - `value` / `defaultValue` = one object `{ from, to, amount }`, `currencies`, `rate(from, to)`, `onChange(value, received)`, `trend`, `holdFor` seconds + `onExpire: () => Promise`
  - Two inputs; each side keeps its currency and travels; swap can be turned round half way with place and speed
  - Order after a swap: sides + amounts, 260 ms later rate + trend line. New currency: coin flips, letters 45 ms apart, amount after 110 ms, rate after 260 ms
  - 2026-12-26: parts `Sides`, `Side role`, `SideLabel`, `Currency`, `Coin`, `Amount`, `Turn`, `Rate`, `Quote`, `Hold`, `Trend`, `Picks`, `Pick currency`; `useCurrencySwap()` with `swap()`, `pick()`, `setAmount()`, `hold`; `onHoldChange`; children = the whole layout
  - Trend line: one line that bends to the next pair, never drawn again (0.5 s, oldest day first); turned round half way it keeps place and speed
- `PaymentCard` (cdk `payment-card`)
  - Parts `.Card` > `.Front` / `.Back` (`art` = `.Art`) > `.Number`, `.Detail field` or `name` + `value`; `.Note`; `.Actions` > `.TurnButton`, `.FreezeButton`; `usePaymentCard()` = what function children get. Children = the whole layout, own buttons go into `.Actions`
  - `groups`, `codeLength`, `onRevealChange`; `labels.unfrozen` is said after unfreezing
  - `last4`, `expiry`, `holder`, `label`, `art`, `note`, `onReveal: () => Promise<details>`, `isFrozen` / `defaultFrozen` / `onFreezeChange`, `onTurn`
  - Number and code exist in the page only between reveal and turning back
  - Throw: angle = finger x 0.62, rests on the nearer face of `angle + 0.24 s x speed`; faces swap `visibility` at 90 degrees
  - Every detail is a button: one tap copies, the line under the card says so once; a throw that starts on one copies nothing
  - Frost = strokes on a canvas from the edges inwards, only made when frozen
- `SplitBill` (cdk `split-bill`)
  - Parts `.Head` > `.Total`, `.Bar` (function child = the circle), `.People` > `.Person person` > `.PersonCheck/Name/Amount`, `.Footer` > `.EvenButton`; `useSplitBill()`. Children = the whole layout, own buttons go into `.Footer`
  - People are live; somebody new pays nothing until a press or `value`. `setAmount(id, amount)`
  - `total`, `people`, `value` / `defaultValue` (minor units by id), `onChange`, `onChangeEnd`, `step`
  - Handles are sliders between neighbours; quiet at rest, primary on hover / focus / drag; stick to equal halves for a finger, never for a key
  - Amounts are whole numbers, shares are exact: another total and back gives the same cents; the last person cannot leave
  - Segments are full-width frames with `overflow: hidden`, moved against the color in them, only by `transform` (Safari draws an animated `clip-path` late): no layout while dragging
- `TransactionRow` (cdk `transaction-row`)
  - `title`, `description`, `amount`, `currency`, `image`, `status` pending / settled / failed, `isNew`; `.List`, `.Detail`, `.Actions`
  - In normal page flow: the `height` of the row is animated (as `Disclosure`), so what follows it and a card around the list move along; everything inside the row is `transform` / `opacity`. Moving only the followers by `transform` left a card around the list jumping to its new size
  - Both resting faces are CSS (`[data-open]`), script plays the way between them
  - State of the payment is CSS on `data-status`; a check only where the payment was seen on its way
  - Picture, name and amount of the row become the head of the receipt; one open at a time by default
  - 2026-12-26: parts `Head`, `Thumb`, `Picture`, `Ring`, `Badge`, `Name`, `Title`, `Description`, `Amount`, `Receipt`; `useTransactionRow()`; children = receipt, a function child = the whole row; `href`, `isExpandable`, `formatAmount`, `labels.said`

## Slice 2

Built 2026-12-24. Money (`MoneyPots`, `CashflowLine`) = whole numbers of the smallest unit; prices (`CandleChart`, `PriceTicker`, `OrderBook`) = plain numbers with `digits`

- `MoneyPots` (cdk `money-pots`)
  - `pots`, `amounts`, `defaultAmount`, `onMove(from, to, amount): void | Promise`; a held drop is in no pot, the sum never changes
  - A drop is lifted sideways or after 200 ms rest, so up / down scrolls the page (mock: at once, in any direction)
  - Water = 28 tied points on a canvas, only while it moves; at rest CSS draws the same level
  - 2026-12-26: parts `Hint`, `Pots`, `Pot`, `Tank`, `PotName`, `PotAmount`, `PotGoal`, `Drops`, `Drop`; `useMoneyPots()` with `move()`; the list of pots is live; `amount`, `formatAmount`
- `CashflowLine` (cdk `cashflow-line`)
  - `start`, `today`, `days`, `balance`, `daily`, `items`, `onMove(id, date)`; what is up to today only counts
  - Monotone curve: never shows money that is not there; stacking of bills for every width class from the server, three levels fit under the line
  - Past = full line, future = dots, a dot on today between them, `€0` at the zero line (as in the mock)
  - Reading the line = `scrub-chart`
  - 2026-12-26: parts `Head`, `Headline`, `Lowest`, `Field`, `Items`, `Item`, `Coin`, `Ticks`, `Tip`; `useCashflowLine()`; `items`, `start`, `days`, `today` are live; `onPlanChange`, `formatAmount`, `formatDate`
- `CandleChart` (cdk `candle-chart`)
  - `data`, `last`, `size`, `kind` candles / line / table, `onRead`; rising candles hollow (mock: both solid), table is a third kind
  - Canvas; first picture = SVG from the server that counts from the right edge
  - 2026-12-26: parts `Head`, `Now`, `Price`, `Note`, `Body`, `Plot`, `Mark price time`, `NowButton`, `Table`; `useCandleChart()`; `onAway`, `formatPrice`, `formatTime`; children = the whole layout (were: beside the price, now in `Head`)
- `PriceTicker` (cdk `price-ticker`)
  - `items`, `sort` given / name / move, `isPaused` + own pause button, `onAction`; controls for the order are the app's (mock: built in)
  - A row overtakes only when 0.02 % ahead, never under a mouse or finger
  - 2026-12-26: parts `Head`, `Label`, `PauseButton`, `List`, `Row`, `RowWords`, `RowName`, `RowDescription`, `RowLine`, `RowNumbers`, `RowPrice`, `RowChange`; `usePriceTicker()`; `href` per item, `isPaused` two-way, `defaultPaused`, cdk `onPrices`
- `OrderBook` (cdk `order-book`)
  - `asks`, `bids`, `levels`, `order`, `onOrderChange`, `onPick`, own pause button; a level costs its own price
  - Slides after 180 ms rest, a quick finger scrolls
  - 2026-12-26: parts `Head`, `Label`, `PauseButton`, `Ladder`, `Titles`, `Levels side`, `Row row`, `RowBar`, `RowPrice`, `RowAmount`, `Middle`, `MiddlePrice`, `MiddleWords`; `useOrderBook()`; `isPaused` two-way, `defaultPaused`, `amountDigits`, `formatPrice`, `formatAmount`, `rowHeight`, `middleHeight`. Without `Levels` the cdk copies rows, no list is loaded
- Live data: `refresh()` marks, one write per frame, none off screen / hidden / paused; what waited longer than 300 ms is there without motion
- Replayed cold presses: `targetOf(event)` of `cdk/gestures`, because an icon given by the app is made anew while the page adopts

### What changes, and how

| | From → to | Stays put | Leaves | Comes | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- | --- |
| MoneyPots: lift | water → drop above the finger | names, other pots | part of the water, digits | drop out of the surface | drop follows at once, amount rolls | let go = falls back |
| MoneyPots: fall | drop → water | source pot | drop | splash, higher level, digits | sideways, then down (about 550), splash, amount | caught by the next press: it lands at once |
| MoneyPots: refused | target → source | everything else | the drop out of the target | the drop in the source | after the answer, up, over, down | app sends other pots: its word counts |
| MoneyPots: empty pot | – | everything | – | words | shakes 320 | – |
| CashflowLine: drag | old → new line | axis, other bills | bubble when let go (120) | bubble with day and amount | bill at once, line on a spring per day, headline swaps when its words change | line goes on from the shown one |
| CashflowLine: overlap | bill → one level up | days | – | – | spring 300 / 22 | turns around |
| CandleChart: join | small candles → places of the big ones | newest price | small ones, inside the big one | big ones | together, spring 95 / 19.5 (about 600) | comes apart from where it is |
| CandleChart: new price | end of last candle, tag, digits | all others | old digits | digits, lit 1100 | next frame | newest price wins |
| CandleChart: read | note → open, high, low, close | price | old note | cross, tag | rest 260, then at once | pan or lift ends it |
| CandleChart: table | canvas ↔ table | price, controls | the one | the other | at once | – |
| PriceTicker: price | digits, change, line | name | old digits | new ones, lit 1100 | next frame; line one point every `every` | newest price wins |
| PriceTicker: overtake | row → its new place | the others in order | – | – | 180 ms after the numbers, spring 120 / 19, faster row above; page order after rest | new place from here |
| OrderBook: eaten level | level → gone, others move up | far side | level (200) | a new one at the outside | 250 together | rows go on from where they are |
| OrderBook: order | gap → "Buy 570 for …" | prices | gap | marks, words | at once, colours 120 | follows the finger |

- At rest: 0 frames in all five. First picture is complete without script; `CandleChart`, `PriceTicker`, `OrderBook` start when they are seen (live data), the other two with the first gesture
- Waiting / failed: only `MoneyPots` waits (`data-waiting`); live prices have no failed state, the app stops setting them
- Reduced motion: the last picture at once, no throw, no splash

### Showcase

- `showcase-finance`: a bank on 390 px, three views; wide screens show them side by side. One balance signal; payments pass one function (pending → settled → balance)

## Tests

- cdk: `libs/cdk/tests/<name>.browser.test.tsx` with real pointer events; `money.test.ts`
- ui: `libs/ui/tests/<name>.server.test.tsx`, `<name>.browser` behaviour in the examples (production pages, cold first gesture)
