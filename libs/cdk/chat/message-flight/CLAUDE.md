# @rivetjs/cdk/chat/message-flight

> **Keep this file current:** update it in the same change as the code here.

`flyMessage(from, { viewport, message, bubble, text, patience }) → cancel`. A sent message flies from where it was typed to its bubble. `fly.ts` = all code, `index.tsx` = entry. Consumer: ui `message-flight` (`PromptInput flight`).

- Order: remember the text's place → `MutationObserver` on the viewport sees the message (microtask, before a frame) → copy of the bubble in the smallest element around `from` and the viewport (a scroller would cut it off).
- Two layers: `carrier` stands where the bubble rests and gets the same slide keyframes as the conversation; `copy` inside flies relative to it. So the first frame is on the typed letters and the last on the bubble, whatever the conversation does.
- Slide = `translateY` on the viewport's first child, spring, takes over the speed of the slide before it. `conversation.top` is read every frame while a message is awaited (at most `patience`).
- Something else moves the conversation (stream, resize, scroll): `follow()` puts the carriers back on their bubbles.
- The copy carries the bubble's own box styles (`LOOK`): rules scoped to an ancestor do not reach it. Rules for what is inside the bubble must not depend on an ancestor outside it.
- One line on both sides = the same letters; otherwise the typed text fades over into the bubble. Lines are measured (canvas), not taken from the height of the field: a field may be taller than its text.
- `data-flight-line="<name>"` beside the field and in the bubble (`board`): the line in the copy starts on the one beside the field, colour and size too; more words there (a wider box) fade as a tail; its first place hides its text for 300 ms, the box may still be closing. Parts of the bubble around such lines fade their ground, not their opacity. Only when the typed text flies.
- `data-flight-piece="<name>"` beside the field and in the message, outside its bubble (files): each piece has its own copy and flies to its own place; one that was scrolled out of `data-flight-row` comes from the side. If no name matches, nothing flies. The row gets `data-flown` for 400 ms: ui skips its own entrance.
- Several waiting: the one with the same text wins, else the oldest.
- The real bubble is `opacity: 0` until the copy lands; `end()` restores its inline value.
- Reduced motion, a hidden page or no WAAPI: no flight, the conversation goes to its end.
- `makeRoom(from, options) → cancel`: a wait without a `source`. First change of the conversation → `settle` + `slide` + new blocks pop in (`admit`). Not at the end of the conversation → does nothing.
- `remember()` runs once per frame while something is awaited: top of the content, places of the rows that can be seen (from the end up), the `[data-message-line]` that shows. `settle()` moves rows whose place inside the content changed (a line in the middle went away), and a copy of a line that is gone fades out in 130 ms.
- The line under your last message: the new one starts where the old one stood. Not after `data-group-start`.
- Tests: `tests/message-flight.browser.test.tsx`.
