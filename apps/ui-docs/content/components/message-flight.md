---
title: MessageFlight
description: "The message you send flies from the composer to its place in the conversation."
template: reference
status: experimental
related: [components/prompt-input, components/chat-conversation, components/chat-message, components/prompt-suggestion]
---

A sent message starts exactly on the letters you typed and lands as a bubble. The conversation moves up with it, so you never lose sight of what you wrote. Use it in a chat between people or with an assistant.

## Usage

::example{id=message-flight-basic}

## Anatomy

```tsx
import { flyMessage } from "@rivetjs/ui/message-flight";

<PromptInput flight={flyMessage} onSubmit={send}>
  …
</PromptInput>;
```

`flight` is all a composer needs. A composer without it ships none of this code.

For anything else that sends a text, call `flyMessage` with the pressed element right before you send:

```tsx
<PromptSuggestion.Item
  onPress={(event) => {
    flyMessage(event.target);
    send("On my way!");
  }}
>
  On my way!
</PromptSuggestion.Item>
```

## Examples

### Messages of others

Call `makeRoom` right before you add a message that somebody else sent. The conversation glides up instead of jumping, and the message pops in.

```tsx
makeRoom(conversation);
messages.set([...messages(), answer]);
```

::example{id=chat-conversation-groups}

Whoever has scrolled up stays where they read. An answer that shows typing dots first does not need it: [TypingPresence](/components/typing-presence/) makes its own room.

### With an assistant

The answer comes in after your message. The suggestions fly too.

::example{id=ai-chat}

## Behavior

- It waits for the next `ChatMessage.User` in the closest `ChatConversation`, up to one second, so a message that a server confirms first flies too. The returned function calls it off.
- One line of text turns into the bubble letter by letter. Text that breaks into lines at other places in the bubble goes over into it.
- A bubble with more in it than text needs its text in `ChatMessage.Content`. The rest fades in around the letters.
- Files fly on their own: from `PromptInput.Attachments` to the `ChatAttachment` with the same `name` in the message. For things of your own, put `data-flight-piece` with the same name on both ends; a row that scrolls sideways gets `data-flight-row`.
- The message you answer flies too: from `SwipeReply.Quote` above the field into `ChatMessage.Quote` in the bubble. For lines of your own, put `data-flight-line` with the same name on both ends.
- A message without the text you typed, such as a recording, rises from the middle of the composer.
- The conversation goes to its end. Older messages move from where they are, without a jump.
- Several messages in a row each go on to their own place.
- A `ChatMessage.Meta` line under your last message stays where it is and ends up under the new one.

## API Reference

`flyMessage(from, options?)` and `makeRoom(from, options?)` return `() => void`, which calls it off. `from` of `makeRoom` is the conversation or anything next to it.

| Option     | Type                  | Default                                             |
| ---------- | --------------------- | --------------------------------------------------- |
| `viewport` | `HTMLElement \| null` | the closest `ChatConversation` around `from`        |
| `message`  | `string`              | `"[data-slot=chat-message][data-role=user]"`        |
| `bubble`   | `string`              | `"[data-slot=chat-message-bubble]"`                 |
| `text`     | `string`              | `"[data-slot=chat-message-content]"`, or the bubble |
| `patience` | `number`              | `1000` ms                                           |

Without these components, use [the behavior alone](site:cdk/foundations/chat/#message-flight).

## Accessibility

What flies is a copy that screen readers and the keyboard do not see; the real message is in the conversation from the first moment, so it is announced as usual. With reduced motion the message is in its place at once.

## Related Components

- [PromptInput](/components/prompt-input/): the composer it starts from.
- [ChatConversation](/components/chat-conversation/): the place it goes to.
- [ChatAttachment](/components/chat-attachment/): files that fly with the text.
