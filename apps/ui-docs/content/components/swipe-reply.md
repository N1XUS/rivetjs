---
title: SwipeReply
description: "Swipe a chat message to answer it; hold it to throw a reaction onto it."
template: reference
status: experimental
related: [components/chat-message, components/chat-conversation, components/prompt-input, components/swipe-actions]
---

Use it in a chat between people. Pull a message to the right to answer it. Hold it and a bar of reactions comes out; let go on one and it jumps onto the message. For your own markup, use [`attachSwipeReply`](site:cdk/foundations/swipe-reply/).

## Usage

```tsx
import { SwipeReply } from "@rivetjs/ui/swipe-reply";
```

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

The children are the message. What stands around it is drawn for you, and each piece can be replaced:

```tsx
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export default () => (
  <>
    <SwipeReply
      onReply={() => {}}
      renderBadge={() => <SwipeReply.Badge />}
      renderActions={() => (
        <SwipeReply.Actions>
          <SwipeReply.ReplyButton />
          <SwipeReply.ReactButton />
          <SwipeReply.Action aria-label="Copy">Copy</SwipeReply.Action>
        </SwipeReply.Actions>
      )}
      renderBar={() => (
        <SwipeReply.Bar>
          <SwipeReply.Reactions>{(reaction) => <SwipeReply.Reaction reaction={reaction().id} />}</SwipeReply.Reactions>
          <SwipeReply.More />
        </SwipeReply.Bar>
      )}
    >
      <ChatMessage.Bubble>Coffee first?</ChatMessage.Bubble>
    </SwipeReply>
    <SwipeReply.Quote text="Coffee first?" author="Noor">
      <SwipeReply.QuoteIcon />
      <SwipeReply.QuoteBody>
        <SwipeReply.QuoteAuthor />
        <SwipeReply.QuoteText />
      </SwipeReply.QuoteBody>
      <SwipeReply.QuoteDismiss />
    </SwipeReply.Quote>
  </>
);
```

## Examples

### Disabled

::example{id=swipe-reply-disabled}

### Controlled

::example{id=swipe-reply-controlled}

`reaction` takes a signal or a value. With a value, store what `onReactionChange` gives you. Picking the same one again gives `null`.

### Reactions

::example{id=swipe-reply-reactions}

`reactions` takes up to six. The `icon` is a lucide icon, an emoji, or a function that draws a picture.

### Custom Reaction

::example{id=swipe-reply-custom-reaction}

A function in `SwipeReply.Reaction` or `SwipeReply.Badge` gets the reaction, `isPicked()`, and our drawing as `defaultChildren()`.

### Several People

::example{id=swipe-reply-counts}

`counts` has the number of each reaction, yours included. The picked icon flies to its number. `useSwipeReply()` opens the bar from anything in the message.

### Custom Bar and Buttons

::example{id=swipe-reply-custom-bar}

The finger slides over `SwipeReply.More` like over a reaction, and letting go on it is a press. Use it for a longer list of emoji too.

### Text Selection

::example{id=swipe-reply-selectable}

A finger that holds a message cannot select its text at the same time, and neither can a mouse that pulls it. With `isSelectable` the mouse selects text and uses the buttons. Turn it on when people work with the chat on a computer.

### Chat

::example{id=swipe-reply-chat}

`onReply` tells you which message is answered. Keep it, show it in `SwipeReply.Quote`, move the focus to the text field, and store it with the new message.

`ChatMessage.Quote` shows it inside the reply. With `flight={flyMessage}` on the composer, the quoted lines leave the box above the field together with the text you typed. See [Message flight](/components/message-flight/).

### Custom Quote

::example{id=swipe-reply-custom-quote}

`isOpen` opens the box for a message without a text.

### Other Languages

::example{id=swipe-reply-languages}

## Customization

### Tailwind CSS

::example{id=swipe-reply-custom-styles}

### Global CSS

```css
@layer components {
  .swipe-reply__bar {
    @apply rounded-lg border border-border shadow-none;
  }

  .swipe-reply__reaction {
    @apply rounded-md;
  }
}
```

## Decisions

- `SwipeReply` goes around the bubble, not around the whole row. It is as wide as the bubble, so the reaction sits on its corner.
- `isOwn` is for your own messages on the far side: the reaction and the buttons move to their other corner.
- The scroll container needs `overflow-x-hidden`: a pulled message leaves it for a moment.
- `SwipeReply.Quote` goes above the text field. Its words stay while it closes.
- A click handler of yours on a part runs first, and `preventDefault()` in it stops ours. A pull or a hold is not a click: turn those off with `isDisabled`.

## Styling Reference

### CSS Classes

- `.swipe-reply` - Around the bubble. `.swipe-reply--own` for `isOwn`.
- `.swipe-reply__content` - What moves.
- `.swipe-reply__arrow` - Comes out behind the message.
- `.swipe-reply__badge`, `.swipe-reply__badge-spot` - The reaction and the disc under it.
- `.swipe-reply__icon` - Around an emoji or a picture.
- `.swipe-reply__counts`, `.swipe-reply__count`, `.swipe-reply__count-icon` - Reactions with numbers.
- `.swipe-reply__pill`, `.swipe-reply__plate` - The shape around all of them, and the one behind yours.
- `.swipe-reply__actions`, `.swipe-reply__action` - The buttons, shown on hover and focus.
- `.swipe-reply__bar`, `.swipe-reply__reaction` - The bar and its buttons.
- `.swipe-reply__quote`, `.swipe-reply__quote-box`, `.swipe-reply__quote-icon`, `.swipe-reply__quote-body`, `.swipe-reply__quote-author`, `.swipe-reply__quote-text`, `.swipe-reply__quote-dismiss` - The quote.

### CSS Variables

- `--chat-message-bubble-max-width` - Comes from ChatMessage. `SwipeReply` takes it over from the bubble.

### Data Attributes

- `[data-swiping]` on the message - From the first move until it is back.
- `[data-armed]` on the message - Letting go answers.
- `[data-reacting]` on the message - The bar is open or a reaction is in the air.
- `[aria-pressed="true"]` on a reaction or a number - It is yours.
- `[data-color]`, `[data-filled]` on a reaction.
- `[data-open]` on the quote.
- `[data-slot]`: `swipe-reply`, `swipe-reply-content`, `swipe-reply-arrow`, `swipe-reply-badge`, `swipe-reply-counts`, `swipe-reply-count`, `swipe-reply-actions`, `swipe-reply-action`, `swipe-reply-reply-button`, `swipe-reply-react-button`, `swipe-reply-bar`, `swipe-reply-reaction`, `swipe-reply-more`, `swipe-reply-quote`, `swipe-reply-quote-box`, `swipe-reply-quote-body`, `swipe-reply-quote-author`, `swipe-reply-quote-text`, `swipe-reply-quote-dismiss`.

## API Reference

See the [full module API](/api/rivetjs/ui/swipe-reply/) for every named export and prop type.

### SwipeReply

| Prop               | Type                                       | Default              | Description                                                 |
| ------------------ | ------------------------------------------ | -------------------- | ----------------------------------------------------------- |
| `onReply`          | `() => void`                               | -                    | Pulled and let go, or the Reply button. Without it, no pull |
| `reaction`         | `string \| null \| Signal<string \| null>` | -                    | Id of the reaction on the message, controlled               |
| `defaultReaction`  | `string \| null`                           | `null`               | The same, uncontrolled                                      |
| `onReactionChange` | `(reaction: string \| null) => void`       | -                    | A reaction was picked, or taken off                         |
| `reactions`        | `SwipeReplyReaction[]`                     | 4 icons              | What the bar offers. An empty list turns holding off        |
| `renderBadge`      | `(state) => Content`                       | `SwipeReply.Badge`   | On the corner: `SwipeReply.Badge` or `SwipeReply.Counts`    |
| `renderActions`    | `(state) => Content`                       | `SwipeReply.Actions` | The buttons beside the message                              |
| `renderBar`        | `(state) => Content`                       | `SwipeReply.Bar`     | What a hold opens                                           |
| `isOwn`            | `boolean`                                  | `false`              | Your own message                                            |
| `isSelectable`     | `boolean`                                  | `false`              | A mouse selects text instead of pulling                     |
| `isDisabled`       | `boolean`                                  | `false`              | No gestures, and the buttons are off                        |
| `isSilent`         | `boolean`                                  | `false`              | No vibration                                                |
| `labels`           | `Partial<SwipeReplyLabels>`                | English              | See below                                                   |

Also takes `div` props.

`state`, and what `useSwipeReply()` returns inside the message, has `isOpen()`, `reaction()`, `reply()`, `open()`, `close()` and `pick(id)`.

| Label                    | Default              | Used for                                |
| ------------------------ | -------------------- | --------------------------------------- |
| `reply`                  | `"Reply"`            | The Reply button                        |
| `react(current)`         | `"React, now Heart"` | The React button; `current` may be left |
| `reactions`              | `"Reactions"`        | The bar                                 |
| `more`                   | `"More reactions"`   | `SwipeReply.More`                       |
| `count(reaction, count)` | `"Heart, 4"`         | A number                                |

### SwipeReplyReaction

| Field      | Type                                                                      | Default     | Description                           |
| ---------- | ------------------------------------------------------------------------- | ----------- | ------------------------------------- |
| `id`       | `string`                                                                  | -           | What `reaction` holds                 |
| `label`    | `string`                                                                  | -           | Name for screen readers               |
| `icon`     | `IconNode \| string \| (() => Content)`                                   | -           | A lucide icon, an emoji, or a picture |
| `color`    | `"default" \| "accent" \| "danger" \| "warning" \| "success" \| "violet"` | `"default"` | Colour of a lucide icon               |
| `isFilled` | `boolean`                                                                 | `false`     | Filled with that colour               |

### Parts

| Part                                                         | Props of its own                                                      |
| ------------------------------------------------------------ | --------------------------------------------------------------------- |
| `SwipeReply.Badge`                                           | `children`: a function gets `reaction`, `isPicked`, `defaultChildren` |
| `SwipeReply.Counts`                                          | `counts`: the number of each reaction by its id                       |
| `SwipeReply.Count`                                           | `reaction`, `count`                                                   |
| `SwipeReply.Reactions`                                       | `children`: `(reaction) => Content`                                   |
| `SwipeReply.Reaction`                                        | `reaction`, and `children` as in `SwipeReply.Badge`                   |
| `SwipeReply.Action`, `.ReplyButton`, `.ReactButton`, `.More` | `button` props                                                        |

### SwipeReply.Quote

| Prop          | Type                        | Default              | Description                                         |
| ------------- | --------------------------- | -------------------- | --------------------------------------------------- |
| `text`        | `string \| null`            | -                    | The message that is answered. `null` closes the box |
| `author`      | `string \| null`            | -                    | Who wrote it                                        |
| `isOpen`      | `boolean`                   | `true` with a `text` | For a message without a text                        |
| `onDismiss`   | `() => void`                | -                    | The cross was pressed: set `text` to `null`         |
| `focusTarget` | `() => HTMLElement \| null` | the next text field  | Gets the focus after the cross                      |
| `labels`      | `{ dismiss?: string }`      | `"Cancel reply"`     | Name of the cross                                   |
| `children`    | `Content`                   | icon, body, cross    | Your own row                                        |

Also takes `div` props.

## Accessibility

- Every message has a Reply and a React button that are described by its text. A mouse sees them on hover, a keyboard on focus, a screen reader always.
- React opens the bar with the focus in it. Arrow keys move, Enter picks, Escape closes, and the focus goes back to the button.
- The React button says which reaction is on the message.
- Closing the quote moves the focus to the text field after it, or to `focusTarget`.
- A number of `SwipeReply.Counts` is a button that says the reaction, how many chose it, and whether you did.
- With reduced motion the reaction appears in place.
- Right to left: the pull goes to the left.
- On iOS the very first hold on a fresh page may lose the finger. The bar then stays open and is used by tapping.

## Related Components

- [ChatMessage](/components/chat-message/): Bubbles, avatars, actions.
- [ChatConversation](/components/chat-conversation/): The scroll container of the messages.
- [PromptInput](/components/prompt-input/): The composer below the quote.
- [ChatMessageActions](/components/chat-message-actions/): Copy, retry and feedback for answers of an assistant.
- [HoldMenu](/components/hold-menu/): Actions with words instead of reactions.
- [SwipeActions](/components/swipe-actions/): The gesture for rows of a list.
