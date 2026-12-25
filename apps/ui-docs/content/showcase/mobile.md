---
title: Trip on a phone
description: "A weekend with friends in three views for a thumb: a plan over a photo, photos chosen with one stroke, a chat with answers, and one live pill for all of them."
template: guide
status: experimental
related: [components/layered-card, components/swipe-actions, components/slide-to-confirm, components/select-grid, components/swipe-reply, components/live-pill, components/action-bar, components/segment]
---

An invented trip to an island. Open it on a phone, or use the mouse: every gesture works with both, and has a button or a key that does the same.

::example{id=showcase-mobile}

## What to try

- Pull the plan down. The others have added something for the night.
- Drag a row to the right to tick it off, to the left to take it off the plan.
- Scroll the plan up to the end and slide to pay. The pill says it is paid, then goes back to the ferry.
- Hold a photo and draw over more of them. Send them, then press the pill: it opens the chat they went to.
- Drag a message to the right to answer it, or hold it for a reaction.
- Press the pill, or pull it down, for the ticket.

## How the parts work together

- One signal names the scene of the [LivePill](/components/live-pill/). The views only report what happened, and the app decides what the pill says and for how long.
- The plan is a [LayeredCard](/components/layered-card/). Its rows are [SwipeActions](/components/swipe-actions/) in a list with an inset, so sideways drags belong to the row and all others to the card. [SlideToConfirm](/components/slide-to-confirm/) takes its own.
- The photo and the words over it move with `--layered-card-progress`. This is CSS alone.
- [SelectGrid](/components/select-grid/) keeps the chosen keys in a signal. The [ActionBar](/components/action-bar/) shows while there are any.
- The three views stay in the page. The two that are away are `inert`, so the keyboard does not land in them, and each keeps its place in the scroll.

## Next steps

- Change the reactions and what an answer looks like with [SwipeReply](/components/swipe-reply/).
- Open a page on top of a view with [SwipeBack](/components/swipe-back/).
- Let a list jump by letter with [IndexRail](/components/index-rail/).
