---
title: Typing presence
description: "Typing dots whose bubble grows into the message that follows."
template: guide
status: experimental
related: [foundations/gestures, foundations/text-transition, foundations/chat]
---

`attachTypingPresence` turns a bubble of dots into the message. For a styled one, use [`TypingPresence`](https://ui.rivetjs.severyn.pro/components/typing-presence/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<li>
  <div data-typing-presence data-typing class="bubble">
    <div data-typing-skin class="skin" aria-hidden="true"></div>
    <div data-typing-content class="content"></div>
    <div data-typing-dots class="dots" role="status" aria-label="Mia is typing"><i></i><i></i><i></i></div>
  </div>
</li>
```

While `data-typing` is set, the bubble has the size of the dots and the content is not laid out. `data-landing` keeps the dots in view while they run into the first letters.

```css
.bubble {
  position: relative;
  isolation: isolate;
  width: fit-content;
  padding: 10px 16px;
}
.bubble[data-typing] {
  width: 64px;
  height: 42px;
}
.skin {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 24px;
  background: whitesmoke;
}
.bubble[data-typing] > .content {
  display: none;
}
.dots {
  display: none;
  position: absolute;
  bottom: 17px;
  inset-inline-start: 15px;
  gap: 5px;
}
.bubble:is([data-typing], [data-landing]) > .dots {
  display: flex;
}
```

## Attach

```tsx check
import { attachTypingPresence, type TypingPresenceController } from "@rivetjs/cdk/typing-presence";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Bubble(props: { children: Content; isTyping: boolean; onLeft: () => void }) {
  const root = ref<HTMLDivElement>();
  let presence: TypingPresenceController | undefined;
  clientEffect(
    () => {
      const isTyping = props.isTyping;
      // After the text is in the document.
      queueMicrotask(() => {
        presence ??= attachTypingPresence(root()!, { onLeft: () => props.onLeft() });
        presence.show(isTyping);
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => presence?.destroy());
  return (
    <div ref={root} data-typing-presence="" data-typing="">
      {props.children}
    </div>
  );
}
```

The controller changes `data-typing` itself: it measures the small bubble before the large one is laid out. Do not bind the attribute to your state.

## Options

| Option               | Default    | Behavior                                                                    |
| -------------------- | ---------- | --------------------------------------------------------------------------- |
| `row()`              | the bubble | What takes the place in the list. A list item around it is found by itself. |
| `avatar()`           | -          | Comes in with the bubble and slides along when it grows.                    |
| `onChange(isTyping)` | -          | `data-typing` was set or removed.                                           |
| `onLeft()`           | -          | Stopped without a message, and the gap is closed: take the row out.         |

## Controller

| Member                  | Behavior                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `show(isTyping, isNew)` | `true`: the dots. `false`: the message, or the row leaves without one. `isNew`: the row just came in.  |
| `destroy()`             | Removes styles and running animations.                                                                 |

## Accessibility

- The message is plain text in the document from the first moment. The words that move are a copy with `aria-hidden`.
- With reduced motion the message is there at once.
