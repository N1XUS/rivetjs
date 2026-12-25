# libs/cdk/swipe-reply

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/swipe-reply`: `attachSwipeReply(message, options)` → `{ isOpen, reply, open, close, pick, key, press, cancel, destroy }`; `moveQuote(box, isOpen, before)`. Base = `../gestures`. ui = `@rivetjs/ui/swipe-reply`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

| File        | What                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------- |
| `attach.ts` | pull, hold, bar (place, entrance, slide to pick, keys, focus)                                |
| `flight.ts` | arc, landing (`HOPS`: 19 px, then 7 px), the message gives (`GIVE`), sparks, `sendOff` ghost |
| `quote.ts`  | box above the composer; the arrow of the last answered message (≤ 600 ms ago) flies into it  |

## DOM contract

- `[data-swipe-reply]` (stays) > `[data-reply-content]` (moves) > `[data-reply-arrow]`, `[data-reaction-badge=<id>]` > `svg` + optional `[data-reaction-spot]`.
- `[data-reaction-bar]` (`data-side="end"` = aligned with the far edge) > `[data-reaction=<id>]` > `svg`.
- `[data-reply-quote]` > box laid out against the bottom edge > `[data-reply-quote-icon]`, `[data-reply-quote-text]`.
- State on the message: `data-swiping`, `data-armed`, `data-reacting` (bar open or icon in flight: raise it above its neighbours).

## Invariants

- The app renders bar and badge. `onOpenChange(true)` / `onReact(id)` → `whenThere` looks once per frame (12 at most) and animates before the first paint. `onOpenChange(false)` comes after the bar has left.
- Pull 56 px, back at 46; follows 1:1 to 72 px, then resistance 40. Hold 380 ms. A drag cancels the hold, the hold cancels the drag.
- Bar above the message, below when less than 66 px to the edge of the scroll container; kept 8 px inside it.
- Let go where it was held → the bar stays for tapping. Slide → the button under the finger comes up; let go on it picks, elsewhere closes.
- Same reaction again → `onReact(null)`. The old badge leaves as a copy (`sendOff`), so the app may remove it at once.
- The list may be rebuilt by `onReact` (a resumed `<For>` does that on its first write): `place()` finds the message again by position and text, the flight plays there.
- `open()` is for buttons: it moves the focus into the bar and `close()` gives it back.
- The author and text of the ui box carry `data-flight-line`: `flyMessage` takes them into the reply (`ChatMessage.Quote`).
- `moveQuote` after the box has its final size; it returns that size (measured right after, the box has the height of its first frame: closing had no motion until 2026-12-25). Its height is animated (layout per frame): one small box, no finger on it.
- A pulled message leaves its scroll container sideways: that one needs `overflow-x: hidden`.

## Tests

- `../tests/swipe-reply.browser.test.tsx`; ui `libs/ui/tests/swipe-reply.server.test.tsx`; real touch: ui-docs examples `swipe-reply-*`.
