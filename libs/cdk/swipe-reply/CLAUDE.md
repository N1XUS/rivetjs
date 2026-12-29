# libs/cdk/swipe-reply

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/swipe-reply`: `attachSwipeReply(message, options)` → `{ isOpen, reply, open, close, pick, key, press, cancel, destroy }`; `moveQuote(box, isOpen, before)`; `reactionCounts(find)` → `{ note, go, end }`. Base = `../gestures`. ui = `@rivetjs/ui/swipe-reply`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File               | What                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `types.ts`         | options and controller                                                                      |
| `attach.ts`        | the states: bar open and closed, pick, hold, keys. Start here                               |
| `pull.ts`          | the message under a finger, and the answer                                                  |
| `bar.ts`           | place, entrance and exit of the bar                                                         |
| `bar-buttons.ts`   | the button under the finger, the one a key goes to                                          |
| `rendered.ts`      | waits for what the app renders, finds a message again after its list was rebuilt            |
| `flight.ts`        | the icon flies to the message; `sendOff` = copy of the reaction that goes                   |
| `flight-frames.ts` | arc, landing (`HOPS`: 19 px, then 7 px), how the message gives (`GIVE`)                     |
| `sparks.ts`        | sparks at the landing                                                                       |
| `counts.ts`        | the row of several people: when to look at it, when to move                                 |
| `counts-row.ts`    | reads where everything in the row stands                                                    |
| `counts-motion.ts` | moves it: mark glides, shape grows, a new one pops in, one that goes fades                  |
| `quote.ts`         | box above the composer; the arrow of the last answered message (≤ 600 ms ago) flies into it |

ui (`libs/ui/src/components/swipe-reply`):

| File                                                                 | What                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `root.tsx`                                                           | props, state, the message with what stands around it. Start here |
| `controller-options.ts`                                              | props and signals → options of `attachSwipeReply`                |
| `context.ts`                                                         | what the parts share, `useSwipeReply`                            |
| `reactions.ts`, `reaction-icon.tsx`                                  | our four reactions, how one is drawn                             |
| `badge.tsx`, `counts.tsx`, `counts-motion.ts`                        | the reaction on the message, or a row with numbers               |
| `actions.tsx`, `bar.tsx`                                             | buttons beside the message, the bar that a hold opens            |
| `quote.tsx`, `quote-parts.tsx`, `quote-context.ts`, `field-after.ts` | the box above the composer, where the focus goes after it        |
| `labels.ts`, `props.ts`                                              | words, props that several parts share                            |

## Markup

```
[data-swipe-reply]             stays; the bar is placed against it. Gets data-swiping, data-armed, data-reacting
  [data-reply-content]         moves: the bubble, the arrow and the reaction on it
    [data-reply-arrow]         outside of the edge that the message leaves
    [data-reaction-badge=<id>] the reaction on the message, rendered by the app
      [data-reaction-spot]     disc under the icon, optional
      [data-reaction-icon]     what flies; without it the whole element does
    <row>                      in place of the badge when several people react
      [data-reaction-pill]     shape around all, absolute, at the back; optional
      [data-reaction-count=<id>]   position: relative; aria-pressed="true" = yours
        [data-reaction-plate]  behind the one that is yours, absolute, seen only there; optional
        [data-reaction-icon]
  [data-reaction-bar]          rendered while it is open; data-side="end" = aligned with the far edge
    [data-reaction=<id>]       any width, gap and nesting; aria-pressed="true" = own one
      [data-reaction-icon]
    [data-reaction-more]       a button that is no reaction: letting go on it clicks it

[data-reply-quote]             the box above the composer
  <box>                        laid out against the bottom edge
    [data-reply-quote-icon], [data-reply-quote-text]
```

`data-reacting` = bar open or icon in flight: raise the message above its neighbours.

## Invariants

- The app renders bar and badge. `onOpenChange(true)` / `onReact(id)` → `whenThere` looks once per frame (12 at most) and animates before the first paint. `onOpenChange(false)` comes after the bar has left.
- Pull 56 px, back at 46; follows 1:1 to 72 px, then resistance 40. Hold 380 ms. A drag cancels the hold, the hold cancels the drag.
- Bar above the message, below when less than 66 px to the edge of the scroll container; kept 8 px inside it.
- Let go where it was held → the bar stays for tapping. Slide → the nearest button by layout comes up; let go on it picks, elsewhere closes.
- A button of the bar that is `disabled` / `aria-disabled` is not raised, picked or reached with the arrows; letting go on it closes the bar.
- Same reaction again → `onReact(null)`. The old badge leaves as a copy (`sendOff`), so the app may remove it at once.
- Landing target: `[data-reaction-count=<id>]`, else the badge. A count that was there before keeps a standing copy of its icon until the flight lands.
- `reactionCounts`: `note()` before the app writes, `go()` after, before the next picture. Layout is final at once, so a flying icon has a fixed place to land on. Neighbours move with `left`, not with a transform (a stacking context would lift the plate over them).
- The list may be rebuilt by `onReact` (a resumed `<For>` does that on its first write): `rememberPlace` finds the message again by position and text, the flight plays there. It compares the text without badge and counts: a changed number does not lose the message.
- `open()` is for buttons: it moves the focus into the bar and `close()` gives it back.
- The author and text of the ui box carry `data-flight-line`: `flyMessage` takes them into the reply (`ChatMessage.Quote`).
- `moveQuote` after the box has its final size; it returns that size (measured right after, the box has the height of its first frame: closing had no motion until 2026-12-25). Its height is animated (layout per frame): one small box, no finger on it.
- A pulled message leaves its scroll container sideways: that one needs `overflow-x: hidden`.
- ui: the root is as wide as its message, so it goes around `ChatMessage.Bubble`, inside `ChatMessage.User` or `ChatMessage.Assistant`. The bar is rendered while it is open; until then a message has two buttons.
- ui `counts-motion.ts`: its effect is made before the row is rendered, so it runs first and the row is remembered as it was.

## Tests

- `../tests/swipe-reply.browser.test.tsx`; ui `libs/ui/tests/swipe-reply{,.server}.test.tsx`; real touch: ui-docs examples `swipe-reply-*`.
