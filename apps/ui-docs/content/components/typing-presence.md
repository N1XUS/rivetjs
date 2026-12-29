---
title: TypingPresence
description: "Typing dots that become the message: the bubble grows and the dots run into the first letters."
template: reference
status: experimental
related: [components/chat-message, components/chat-conversation, components/prompt-input, components/streaming-text]
---

Use it in a chat between people: someone types, then the message is there. The bubble of dots is the bubble of the message, so nothing is swapped and the conversation does not jump. For an answer that arrives word by word from a model, use [StreamingText](/components/streaming-text/).

## Usage

```tsx
import { TypingPresence } from "@rivetjs/ui/typing-presence";
```

::example{id=typing-presence-trip}

## Anatomy

```tsx
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

export default (props: { isTyping: boolean; text: string }) => (
  <ChatMessage.Assistant>
    <ChatMessage.Body>
      <TypingPresence name="Mia" isTyping={props.isTyping}>
        {props.text}
      </TypingPresence>
    </ChatMessage.Body>
  </ChatMessage.Assistant>
);
```

Put the message in the list when somebody starts to type, with an empty text. When it is sent, set the text and `isTyping` in the same item: the row stays the same one.

## Examples

### Custom row

::example{id=typing-presence-custom-row}

In a `ChatMessage` the whole message and its avatar are found for you. In a row of your own say which ones they are.

### In a chat you can write in

::example{id=typing-presence-reply}

Your message flies from the composer to its bubble, then the other side starts to type.

### A picture as the answer

::example{id=typing-presence-support}

Anything can be the message. Plain text arrives word by word, richer content rises as one piece.

## Customization

### Tailwind CSS

::example{id=typing-presence-custom-styles}

### Global CSS

```css
@layer components {
  .typing-presence {
    --typing-presence-background: var(--accent-soft);
    --typing-presence-radius: 12px;
  }
}
```

The variables are set on the bubble, so give them to `.typing-presence` itself, not to a parent.

## Decisions

- When `isTyping` ends without a message, the row leaves and the messages below close the gap. `onLeft` runs after that: take the item out of your list there.
- The text may come a moment after `isTyping` ends. The bubble waits 50 ms before it decides that there is none.
- The words of a long message come closer together, so the last one starts after 0.4 s at most.
- Rows from the server stand still. A row that is added in the browser comes in out of its corner.
- In a list, start with dots only for rows that are added in the browser. A row that the server sent with dots, and that changes before anybody has touched the list, is drawn anew with its message and has nothing to grow from.

## Styling Reference

### CSS Classes

- `.typing-presence` - The bubble.
- `.typing-presence__skin` - Its surface.
- `.typing-presence__content` - The message.
- `.typing-presence__dots`, `.typing-presence__dot` - The dots.

### CSS Variables

- `--typing-presence-background` - Surface of the bubble.
- `--typing-presence-radius` - Its corners.
- `--typing-presence-height` - Height while the dots show.

### Data Attributes

- `[data-typing]` - The dots show.
- `[data-landing]` - The dots run into the first letters.
- `[data-slot]`: `typing-presence`, `typing-presence-skin`, `typing-presence-content`, `typing-presence-dots`.

## API Reference

See the [full module API](/api/rivetjs/ui/typing-presence/) for every named export and prop type.

| Prop       | Type                        | Default                            | Description                                            |
| ---------- | --------------------------- | ---------------------------------- | ------------------------------------------------------ |
| `isTyping` | `boolean`                   | `false`                            | The dots show. Turning `false` they become the message |
| `children` | `Content`                   | -                                  | The message; empty while the person types              |
| `name`     | `string`                    | -                                  | Who types                                              |
| `label`    | `string`                    | `"{name} is typing"`               | What a screen reader hears                             |
| `row`      | `() => HTMLElement \| null` | the `ChatMessage`, else the bubble | What comes and leaves with it                          |
| `avatar`   | `() => HTMLElement \| null` | the avatar of the `ChatMessage`    | The picture that moves along                           |
| `onLeft`   | `() => void`                | -                                  | Stopped without a message, and the row has left        |

The other props go to the bubble. For your own markup, use [`attachTypingPresence`](site:cdk/foundations/typing-presence/).

## Accessibility

- The dots are a `role="status"` with "Mia is typing". Translate it with `label`.
- The message is plain text in the document from the first moment. The words that move are a copy that assistive technology does not see.
- Put the messages in a `role="log"`, as [ChatConversation](/components/chat-conversation/) does, so that a new one is read out.
- With reduced motion the dots stand still and the message is there at once.

## Related Components

- [ChatMessage](/components/chat-message/): The row around it. Its avatar comes, grows and leaves with the bubble.
- [ChatConversation](/components/chat-conversation/): Keeps the newest message in view while the bubble grows.
- [PromptInput](/components/prompt-input/): The composer of your own messages.
- [StreamingText](/components/streaming-text/): Text that is still being written.
- [Skeleton](/components/skeleton/): Content that is loading.
