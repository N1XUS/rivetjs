---
title: Chat helpers
description: Composer keyboard handling, file selection, conversation scrolling and streaming text helpers from @rivetjs/cdk/chat.
template: guide
status: experimental
related: [foundations/markdown, foundations/highlight, components/text-area, components/drop-zone]
---

`@rivetjs/cdk/chat` provides the behavior for a message composer, a conversation viewport and streaming text. You supply the markup and styling.

## Import and example

```tsx check
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/cdk/button";
import { simulateStream, streamText } from "@rivetjs/cdk/chat";

export function StreamingReply() {
  const reply = signal("");
  const pending = signal(false);
  return (
    <>
      <Button
        isPending={pending}
        onPress={async () => {
          reply.set("");
          pending.set(true);
          try {
            await streamText(reply, simulateStream("Your report is ready."));
          } finally {
            pending.set(false);
          }
        }}
      >
        Show reply
      </Button>
      <p>{reply()}</p>
    </>
  );
}
```

The live example adds a composer: `isSubmitKey` decides when Enter sends, and the reply streams into a signal.

::example{id=chat-streaming-reply}

`simulateStream` uses a local timer. For real responses, pass an async iterable or a `ReadableStream` of strings or UTF-8 byte chunks to `streamText`. It appends to the existing signal value; clear the signal yourself when starting a new response.

## API

| Export                   | Signature / default                                        | Behavior                                                                                                                                                         |
| ------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isSubmitKey`            | `(event: KeyboardEvent, allowsNewlines = true) => boolean` | Enter submits; Shift+Enter submits only when newlines are disabled. IME composition, key code 229 and Alt+Enter never submit. Does not prevent the event itself. |
| `supportsFieldSizing`    | `() => boolean`                                            | Cached check for CSS `field-sizing: content`; call in the browser.                                                                                               |
| `autosizeTextArea`       | `(textarea, maxHeight?) => void`                           | Input-handler fallback when native field sizing is unavailable; defaults to the element's CSS max-height.                                                        |
| `AT_BOTTOM_THRESHOLD`    | `24`                                                       | Default distance in pixels for the bottom check.                                                                                                                 |
| `distanceFromBottom`     | `(element) => number`                                      | Remaining scroll distance, including `column-reverse` containers.                                                                                                |
| `isAtBottom`             | `(element, threshold = 24) => boolean`                     | Whether the remaining distance is at most the threshold.                                                                                                         |
| `scrollToBottom`         | `(element, behavior = "smooth") => void`                   | Scrolls to the end. Pass `"auto"` when animated scrolling is inappropriate.                                                                                      |
| `syncAtBottom`           | `(element, threshold = 24) => boolean`                     | Sets `data-at-bottom="true"` or removes it and returns the result. Call from `onScroll`.                                                                         |
| `conversationViewportOf` | `(element: Element \| null) => HTMLElement \| null`        | Finds the closest `[data-chat-viewport]` element.                                                                                                                |
| `dragHasFiles`           | `(event: DragEvent) => boolean`                            | Checks for `"Files"` in `dataTransfer.types`.                                                                                                                    |
| `acceptsFile`            | `(file: { name; type }, accept?) => boolean`               | Matches extensions, MIME types or `type/*`; an omitted or empty filter accepts all files.                                                                        |
| `selectedFiles`          | `(list, accept?, multiple = true) => File[]`               | Filters a FileList or file array; with `multiple=false`, returns at most one matching file.                                                                      |
| `streamText`             | `(target, source, options?) => Promise<string>`            | Appends chunks, updates the signal, and resolves with its accumulated text.                                                                                      |
| `simulateStream`         | `(text, options?) => AsyncGenerator<string>`               | Yields word-sized chunks, preserving whitespace.                                                                                                                 |
| `followHeight`           | `(element, active: () => boolean, options?) => () => void` | Eases the element's height while active, then releases it after settling. Returns cleanup; start it in a client effect.                                          |

### Options

| Type                     | Options and defaults                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `StreamTextOptions`      | `signal?: AbortSignal`; `onChunk?: (text, chunk) => void`, called after an appended chunk. Aborting stops reading and resolves with the text so far.                                        |
| `SimulatedStreamOptions` | `interval = 30` ms, `wordsPerChunk = 1`, `jitter = 0` (clamped to 0–1), `random = Math.random`, `signal?: AbortSignal`. Jitter varies delay and chunk size and adds pauses after sentences. |
| `FollowHeightOptions`    | `maxSpeed = 240` px/s; `smoothing = 90` ms. No-op with reduced motion or without MutationObserver/requestAnimationFrame.                                                                    |

## Message flight

`flyMessage(from, options?)` from `@rivetjs/cdk/chat/message-flight` lets the text you send leave the field and fly to its place in the conversation. Call it right before you add the message. Lines beside the field that are also in the bubble, such as the message you answer, fly with it: give both ends the same name in `data-flight-line`. Things that are sent with the text, such as files, fly to their own places: `data-flight-piece="<name>"` on both ends. If they stand in a row that scrolls sideways, put `data-flight-row` on it: what is out of sight there comes from the side.

::example{id=chat-message-flight}

- `from` is the field, an element around it, or a button whose text is sent.
- The conversation is the closest `[data-chat-viewport]`, or `viewport`. Its first child holds the messages: that is what moves up to make room.
- The next element that matches `message` (default `[data-role="user"]`) flies. `bubble` selects the part of it that does, `text` the letters inside the bubble.
- It waits up to `patience` (default 1000 ms) for the message, so one that a server confirms first flies too. The returned function calls it off.
- What flies is a copy next to the conversation, hidden from screen readers and the keyboard, marked `data-flight`. The real message is there from the first moment.
- With reduced motion nothing flies; the conversation still goes to its end.
- `[data-message-line]` marks a line under a message, such as "18:04, Sent". If the message before was yours too, the line stays where it is and the new message comes in above it. `data-group-start` on a message says that it does not continue the one before.

`makeRoom(from, options?)` does the same for messages you did not send: call it right before you add one. Older messages glide to their places, the new one pops in. `from` is the conversation or anything next to it. Whoever has scrolled up is left where they read.

## Anatomy and styling

These helpers render no elements and assign no `rv-*` classes. Put `data-chat-viewport` on your scroll container if you use `conversationViewportOf`; `syncAtBottom` writes its `data-at-bottom` state. `followHeight` temporarily sets inline `height` and `overflow: clip`, then clears them. Return its disposer from your client effect.

## Keyboard and accessibility

Label the composer textarea and provide a submit button. In its key handler, call `preventDefault()` only when `isSubmitKey(event)` is true and you actually submit. Keep Shift+Enter available for multiline messages and let composition finish before submitting.

Scrolling helpers do not move focus or announce messages. Keep those choices in the conversation UI; avoid making a live region announce every streamed token. File filters only select files; they do not supply a keyboard file picker. Use [FileTrigger](../components/file-trigger.md) alongside a drop target.
