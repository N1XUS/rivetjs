---
title: ChatMessage
description: "Layouts for one chat turn: an assistant turn with avatar, body and actions, or a user bubble."
template: reference
status: experimental
related: [components/chat-conversation, components/chat-message-actions, components/markdown, components/audio-player]
---

`ChatMessage` lays out a single turn. `ChatMessage.Assistant` is a full-width row with an avatar column and a body; `ChatMessage.User` is a right-aligned bubble. The body takes any content: plain text in `Content`, a [Markdown](/components/markdown/) answer, tools, sources, loaders, and an `Actions` row.

## Usage

```tsx
import { ChatMessage } from "@rivetjs/ui/chat-message";
```

::example{id=chat-message-basic}

## Anatomy

```tsx
<ChatMessage.Assistant>
  <ChatMessage.Avatar fallback="AI" />
  <ChatMessage.Body>
    <ChatMessage.Content>Answer</ChatMessage.Content>
    <ChatMessage.Actions>…</ChatMessage.Actions>
  </ChatMessage.Body>
</ChatMessage.Assistant>
<ChatMessage.User>
  <ChatMessage.Bubble>Question</ChatMessage.Bubble>
</ChatMessage.User>
```

`actionsVisibility` sets when the `Actions` row shows: `"always"` (assistant default) or `"hover"` (user default: pointer over or focus within the turn). `isStreaming` on `Assistant` (value or accessor) hides the `Actions` row while the reply streams and fades it in when it ends. `Avatar` with `src` is the ui [Avatar](/components/avatar/); without it the fallback renders as static markup.

`ChatMessage.Meta` is a small muted line for a time, a model or a status. In a [grouped conversation](/components/chat-conversation/#groups) only the last message of a group shows it.

`ChatMessage.Quote` shows the message a reply belongs to: `author` and one line of text, above `Content` in the `Bubble`.

```tsx
<ChatMessage.Bubble>
  <ChatMessage.Quote author="Dario">I can bring the big pot</ChatMessage.Quote>
  <ChatMessage.Content>Yes please, and a ladle</ChatMessage.Content>
</ChatMessage.Bubble>
```

See [SwipeReply](/components/swipe-reply/#chat) for the whole way from the message to its reply.

## Examples

### With Markdown

::example{id=chat-message-with-markdown}

### Loading

Render a [ChatLoader](/components/chat-loader/) in the body until the first token arrives.

::example{id=chat-message-loading}

### Voice messages

::example{id=chat-message-voice}

A compact [AudioPlayer](/components/audio-player/) inside `Bubble`, with the spoken words under it for people who cannot listen. `color="current"` makes the player follow the bubble. To record a message in the composer use [SpeechInput](/components/speech-input/#send-the-recording); the [AI chat showcase](/showcase/chat/) has both.

### Resumability

Static layout; nothing runs at load. An `Avatar` with `src` uses the ui Avatar (image load tracking), which boots its small load effect.

## Styling Reference

The component’s parts emit these additional `data-slot` values: `chat-message-avatar`, `avatar-fallback`.

### CSS Classes

| Class                                | Applied                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `chat-message`                       | turn root; `data-role`, `data-actions` (`always` / `hover`), `data-streaming` |
| `chat-message--assistant` / `--user` | role                                                                          |
| `chat-message__avatar`               | `Avatar`                                                                      |
| `chat-message__body`                 | `Body`                                                                        |
| `chat-message__bubble`               | `Bubble`                                                                      |
| `chat-message__quote`                | `Quote`; its lines: `chat-message__quote-author`, `chat-message__quote-text`  |
| `chat-message__content`              | `Content`                                                                     |
| `chat-message__actions`              | `Actions`                                                                     |
| `chat-message__meta`                 | `Meta`                                                                        |

| CSS variable                      | Default                   | What                                      |
| --------------------------------- | ------------------------- | ----------------------------------------- |
| `--chat-message-bubble-max-width` | `min(80%, 36rem)`         | user bubble width                         |
| `--chat-message-bubble-radius`    | `var(--radius-3xl)`       | corners of the bubble                     |
| `--chat-message-joint-radius`     | 28 % of the bubble radius | corners between two messages of one group |

## API Reference

See the [full module API](/api/rivetjs/ui/chat-message/) for every named export and part prop type.

| Prop                                       | Type                       | Default                          |
| ------------------------------------------ | -------------------------- | -------------------------------- |
| `actionsVisibility` (`Assistant` / `User`) | `"always" \| "hover"`      | assistant `always`, user `hover` |
| `isStreaming` (`Assistant`)                | `boolean \| () => boolean` | `false`                          |
| `isGroupStart` (`Assistant` / `User`)      | `boolean`                  | `false`                          |
| `fallback` (`Avatar`)                      | `Content`                  | —                                |
| `src` / `alt` (`Avatar`)                   | `string`                   | —                                |
| `show` (`Avatar`)                          | `boolean`                  | `true`                           |

Every part takes `class` and `div` attributes.

::api{symbol="@rivetjs/ui/chat-message#ChatMessageRootProps"}

::api{symbol="@rivetjs/ui/chat-message#ChatMessageAvatarProps"}

## Accessibility

turns are plain `div`s with `data-role` (`assistant` / `user`) inside the conversation `log`; `Avatar` without `src` is decorative. Put a visually hidden sender name in `Meta` if the conversation needs one; in a grouped conversation, where only the last `Meta` shows, in the `alt` of `Avatar`.

## Related Components

- [ChatConversation](/components/chat-conversation/)
- [ChatMessageActions](/components/chat-message-actions/)
- [TypingPresence](/components/typing-presence/): Dots of a person who types, in the bubble of the message.
- [Markdown](/components/markdown/)
