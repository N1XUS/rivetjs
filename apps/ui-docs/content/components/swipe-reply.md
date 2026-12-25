---
title: SwipeReply
description: "Swipe a chat message to answer it; hold it to throw a reaction onto it."
template: reference
status: experimental
related: [components/chat-message, components/chat-conversation, components/prompt-input, components/swipe-actions]
---

Use it in a chat between people. Pull a message to the right to answer it. Hold it and a bar of reactions comes out; let go on one and it jumps onto the message.

## Usage

::example{id=swipe-reply-basic}

## Anatomy

```tsx
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export default () => (
  <>
    <ChatMessage.User>
      <SwipeReply isOwn onReply={() => {}}>
        <ChatMessage.Bubble>Coffee first?</ChatMessage.Bubble>
      </SwipeReply>
    </ChatMessage.User>
    <SwipeReply.Quote text={null} />
  </>
);
```

- `SwipeReply` goes around the bubble, not around the whole row. It is as wide as the bubble, so the reaction sits on its corner.
- `isOwn` is for your own messages on the far side: the reaction and the buttons move to their other corner.
- `SwipeReply.Quote` goes above the text field. It opens when `text` is set and closes when it is `null`.
- The scroll container needs `overflow-x-hidden`: a pulled message leaves it for a moment.

## Examples

### Chat

::example{id=swipe-reply-chat}

`onReply` tells you which message is answered. Keep it, show it in `Quote`, move the focus to the text field, and store it with the new message.

`ChatMessage.Quote` shows it inside the reply. With `flight={flyMessage}` on the composer, the quoted lines leave the box above the field together with the text you typed. See [Message flight](/components/message-flight/).

### Own reactions

::example{id=swipe-reply-reactions}

`reactions` takes up to six. Each has an `id`, a `label` for screen readers, a lucide `icon` and a `color`. Keep the choice yourself with `reaction` and `onReactionChange`. Picking the same one again gives `null`.

## Text selection

A finger that holds a message cannot select its text at the same time, and neither can a mouse that pulls it. With `isSelectable` the mouse selects text and uses the two buttons instead. Fingers keep both gestures. Turn it on when people work with the chat on a computer.

## With other components

- [ChatMessage](/components/chat-message/) and [ChatConversation](/components/chat-conversation/): The messages and their scroll container.
- [PromptInput](/components/prompt-input/): The composer below the quote.
- [SwipeActions](/components/swipe-actions/): The gesture for rows of a list.

## Styling Reference

### CSS Classes

- `.swipe-reply` - Around the bubble. `.swipe-reply--own` for `isOwn`.
- `.swipe-reply__content` - What moves.
- `.swipe-reply__arrow` - Comes out behind the message.
- `.swipe-reply__badge`, `.swipe-reply__badge-spot` - The reaction and the disc under it.
- `.swipe-reply__actions`, `.swipe-reply__action` - The two buttons, shown on hover and focus.
- `.swipe-reply__bar`, `.swipe-reply__reaction` - The bar and its buttons.
- `.swipe-reply__quote`, `.swipe-reply__quote-box`, `.swipe-reply__quote-icon`, `.swipe-reply__quote-body`, `.swipe-reply__quote-author`, `.swipe-reply__quote-text`, `.swipe-reply__quote-dismiss` - The quote.

### CSS Variables

- `--chat-message-bubble-max-width` - Comes from ChatMessage. `SwipeReply` takes it over from the bubble.

### Data Attributes

- `[data-swiping]` on the message - From the first move until it is back.
- `[data-armed]` on the message - Letting go answers.
- `[data-reacting]` on the message - The bar is open or a reaction is in the air.
- `[data-color]`, `[data-filled]` on a reaction.
- `[data-open]` on the quote.
- `[data-slot]`: `swipe-reply`, `swipe-reply-content`, `swipe-reply-arrow`, `swipe-reply-badge`, `swipe-reply-actions`, `swipe-reply-reply-button`, `swipe-reply-react-button`, `swipe-reply-bar`, `swipe-reply-reaction`, `swipe-reply-quote`, `swipe-reply-quote-box`, `swipe-reply-quote-body`, `swipe-reply-quote-author`, `swipe-reply-quote-text`, `swipe-reply-quote-dismiss`.

## API Reference

See the [full module API](/api/rivetjs/ui/swipe-reply/) for every named export and prop type.

### SwipeReply

| Prop               | Type                                 | Default | Description                                                 |
| ------------------ | ------------------------------------ | ------- | ----------------------------------------------------------- |
| `onReply`          | `() => void`                         | -       | Pulled and let go, or the Reply button. Without it, no pull |
| `reaction`         | `string \| null`                     | -       | Id of the reaction on the message, controlled               |
| `defaultReaction`  | `string \| null`                     | `null`  | The same, uncontrolled                                      |
| `onReactionChange` | `(reaction: string \| null) => void` | -       | A reaction was picked, or taken off                         |
| `reactions`        | `SwipeReplyReaction[]`               | 4 icons | What the bar offers. An empty list turns holding off        |
| `isOwn`            | `boolean`                            | `false` | Your own message                                            |
| `isSelectable`     | `boolean`                            | `false` | A mouse selects text instead of pulling                     |
| `isDisabled`       | `boolean`                            | `false` | No gestures, and the buttons are off                        |
| `isSilent`         | `boolean`                            | `false` | No vibration                                                |
| `labels`           | `Partial<SwipeReplyLabels>`          | English | `reply`, `react(current)`, `reactions`                      |

### SwipeReplyReaction

| Field      | Type                                                                      | Default     | Description             |
| ---------- | ------------------------------------------------------------------------- | ----------- | ----------------------- |
| `id`       | `string`                                                                  | -           | What `reaction` holds   |
| `label`    | `string`                                                                  | -           | Name for screen readers |
| `icon`     | `IconNode`                                                                | -           | A lucide icon           |
| `color`    | `"default" \| "accent" \| "danger" \| "warning" \| "success" \| "violet"` | `"default"` | Colour of the icon      |
| `isFilled` | `boolean`                                                                 | `false`     | Filled with that colour |

### SwipeReply.Quote

| Prop           | Type             | Default          | Description                                         |
| -------------- | ---------------- | ---------------- | --------------------------------------------------- |
| `text`         | `string \| null` | -                | The message that is answered. `null` closes the box |
| `author`       | `string \| null` | -                | Who wrote it                                        |
| `onDismiss`    | `() => void`     | -                | The cross was pressed: set `text` to `null`         |
| `dismissLabel` | `string`         | `"Cancel reply"` | Name of the cross                                   |

Both take the props of a `div` too. For your own markup, use [`attachSwipeReply`](https://cdk.rivetjs.severyn.pro/foundations/swipe-reply/).

## Accessibility

- Every message has a Reply and a React button that are described by its text. A mouse sees them on hover, a keyboard on focus, a screen reader always.
- React opens the bar with the focus in it. Arrow keys move, Enter picks, Escape closes, and the focus goes back to the button.
- The React button says which reaction is on the message.
- Closing the quote moves the focus to the text field after it.
- With reduced motion the reaction appears in place.
- Right to left: the pull goes to the left.
- On iOS the very first hold on a fresh page may lose the finger. The bar then stays open and is used by tapping.

## Related Components

- [ChatMessage](/components/chat-message/): Bubbles, avatars, actions.
- [ChatMessageActions](/components/chat-message-actions/): Copy, retry and feedback for answers of an assistant.
- [HoldMenu](/components/hold-menu/): Actions with words instead of reactions.
