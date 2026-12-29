---
title: StreamingText
description: "Smooth letter-by-letter text from bursty streams, with natural wrapping and a subtle fade."
template: reference
status: experimental
related: [components/markdown, components/chain-of-thought, components/text-shimmer]
---

`StreamingText` writes text that arrives in bursts letter by letter. New letters fade in where they will stay, so the text wraps like any other and nothing slides.

## Usage

```tsx
import { StreamingText } from "@rivetjs/ui/streaming-text";
```

::example{id=streaming-text-basic}

## Anatomy

```tsx
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { signal } from "@rivetjs/reactivity";

const text = signal("");
const isWriting = signal(true);

export default () => <StreamingText content={text} isStreaming={isWriting} />;
```

Fill the signal with `streamText(text, response.body)` from `@rivetjs/cdk/chat`. `StreamingText.Root` is the same component.

## Examples

### In a list of steps

::example{id=chain-of-thought-streaming}

## Customization

### Tailwind CSS

`speed` sets the pace, `showCaret={false}` leaves out the line behind the last letter.

::example{id=streaming-text-custom-styles}

### Global CSS

```css
@layer components {
  .streaming-text__caret {
    color: var(--foreground);
  }
}
```

## Decisions

- Text that is there at the start is shown whole. Only what is added while `isStreaming` is paced.
- A large burst speeds up, so the text is never more than about 240 ms behind. A hidden tab catches up when it is shown again.
- When `isStreaming` ends, the waiting letters are still written. Text that is replaced or cleared starts anew.
- Emoji and letters with marks stay whole.
- The line stands in the middle of the letters, whatever the font, and takes no room.

[Markdown](/components/markdown/) uses the same letters and the same line for formatted answers.

## Styling Reference

### CSS Classes

- `.streaming-text` - The root.
- `.streaming-text__character` - One letter.
- `.streaming-text__caret` - The line behind the last letter.

### Data Attributes

- `.streaming-text[data-revealing]` - Letters are still waiting.
- `.streaming-text__character[data-new]` - The letter was added after the first picture.

## API Reference

See the [full module API](/api/rivetjs/ui/streaming-text/) for every named export.

::api{symbol="@rivetjs/ui/streaming-text#StreamingTextProps"}

## Accessibility

- The text is in the page once, and letters are not announced one by one. Announce a finished answer at the conversation.
- The line is hidden from assistive technology.
- With reduced motion the text is there at once and the line does not blink.
- The server sends the whole text it has. Nothing runs until the text changes.

## Related Components

- [Markdown](/components/markdown/): answers with headings, lists and code.
- [TextShimmer](/components/text-shimmer/): a word while there is no text yet.
- [ChainOfThought](/components/chain-of-thought/): the steps before the answer.
