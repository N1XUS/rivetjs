---
title: ChatConversation
description: "The scrolling message log of a chat: starts at the newest message, stays there while answers stream, and offers a jump back to the bottom."
template: reference
status: experimental
related: [components/chat-message, components/prompt-input, components/scroll-shadow]
---

`ChatConversation` is the scroll container of a thread. It is a `column-reverse` scroller, so the browser itself starts at the bottom and keeps it pinned while content grows: no scroll script runs at load or while tokens stream. With `scrollButton`, `data-at-bottom` goes away when the user scrolls up and `ScrollButton` appears; without it the root has no scroll handler and a conversation is static markup.

## Usage

```tsx
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
```

::example{id=chat-conversation-basic}

## Anatomy

```tsx
<ChatConversation isStreaming={() => streaming()} scrollButton>
  <ChatConversation.Content>…messages…</ChatConversation.Content>
  <ChatConversation.ScrollButton />
</ChatConversation>
```

`ScrollAnchor` is an optional zero-height marker at the end of the content (e.g. for your own `scrollIntoView`).

Additional exported parts: `ChatConversation.Root`, `ChatConversation.ScrollAnchor`.

## Examples

### Full Chat

Every AI component together: a keyed `For` thread of [ChatMessage](/components/chat-message/) turns with [Markdown](/components/markdown/) answers, a [ChatLoader](/components/chat-loader/) until the first word, [ChatMessageActions](/components/chat-message-actions/), [PromptSuggestion](/components/prompt-suggestion/) pills and a [PromptInput](/components/prompt-input/) with Stop. Answers are canned and stream from a local timer (`simulateStream` from `@rivetjs/cdk/chat`): no network calls. A question flies from the composer, or from its suggestion, to its place: [MessageFlight](/components/message-flight/).

::example{id=ai-chat}

### Groups

::example{id=chat-conversation-groups}

With `isGrouped`, messages of one side that follow each other stand together: a small gap, joined corners, and one picture and one `ChatMessage.Meta` line at the last one. Send a few in a row, or put a reaction on one: it gets the room it needs.

```tsx
<ChatConversation.Content isGrouped>
  <ChatMessage.Assistant>…</ChatMessage.Assistant>
  <ChatConversation.Time>18:24</ChatConversation.Time>
  <ChatMessage.User>…</ChatMessage.User>
  <ChatMessage.User>…</ChatMessage.User>
</ChatConversation.Content>
```

- The messages are direct children of `Content`. Who follows whom is read by the styles, so there is nothing to work out and no script.
- Anything between two messages ends a group. After a pause that is `ChatConversation.Time`; when is yours to decide.
- In a chat of more than two people, put `isGroupStart` on the message of another person.
- [MessageFlight](/components/message-flight/#messages-of-others) moves the conversation when a message comes in.

### Scroll Button

::example{id=chat-conversation-scroll-button}

### Resumability

Pinning is CSS. Without `scrollButton` the root has no handler: a conversation without the button ships no JS at all. With it, the scroll handler (button visibility) resumes on the first user scroll; a resumed chat page runs no code until the user interacts.

## Styling Reference

The component’s parts emit these additional `data-slot` values: `chat-conversation-content`, `chat-conversation-time`, `chat-conversation-scroll-anchor`, `chat-conversation-scroll-button-container`.

### CSS Classes

| Class                                                            | Applied                                                               |
| ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| `chat-conversation`                                              | root scroller (`role=log`); `data-at-bottom`, `data-chat-viewport`    |
| `chat-conversation__stack`                                       | inner column (keeps the reversed scroller's content in reading order) |
| `chat-conversation__content`                                     | `Content`                                                             |
| `chat-conversation__content--grouped`                            | `Content isGrouped`                                                   |
| `chat-conversation__time`                                        | `Time`                                                                |
| `chat-conversation__scroll-anchor`                               | `ScrollAnchor`                                                        |
| `chat-conversation__scroll-button-container` / `__scroll-button` | `ScrollButton` (sticky)                                               |

| CSS variable                     | Default | What                          |
| -------------------------------- | ------- | ----------------------------- |
| `--chat-conversation-max-width`  | `48rem` | content column width          |
| `--chat-conversation-group-gap`  | `1rem`  | between two groups            |
| `--chat-conversation-joined-gap` | `3px`   | between messages of one group |

## API Reference

See the [full module API](/api/rivetjs/ui/chat-conversation/) for every named export and part prop type.

| Prop                          | Type                       | Default              |
| ----------------------------- | -------------------------- | -------------------- |
| `aria-label`                  | `string`                   | `"Conversation"`     |
| `isStreaming`                 | `boolean \| () => boolean` | `false`              |
| `scrollButton`                | `boolean`                  | `false`              |
| `isGrouped` (`Content`)       | `boolean`                  | `false`              |
| `aria-label` (`ScrollButton`) | `string`                   | `"Scroll to bottom"` |
| `behavior` (`ScrollButton`)   | `ScrollBehavior`           | `"smooth"`           |

Other `div` attributes pass to the root; `ScrollButton` takes the [Button](/components/button/) props.

::api{symbol="@rivetjs/ui/chat-conversation#ChatConversationRootProps"}

::api{symbol="@rivetjs/ui/chat-conversation#ChatConversationScrollButtonProps"}

## Accessibility

the root is a focusable `role="log"` (default name "Conversation"), so new messages are announced politely and keyboard users can scroll it; `isStreaming` sets `aria-busy`. The scroll button is named "Scroll to bottom".

## Related Components

- [ChatMessage](/components/chat-message/)
- [TypingPresence](/components/typing-presence/): Someone types, then the message is there.
- [PromptInput](/components/prompt-input/)
- [ScrollShadow](/components/scroll-shadow/)
