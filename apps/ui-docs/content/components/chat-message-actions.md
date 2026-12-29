---
title: ChatMessageActions
description: "Small buttons under a message: copy it, say if it helped, or an action of your own."
template: reference
status: experimental
related: [components/chat-message, components/button]
---

`ChatMessageActions` is the row under an answer. `Copy` puts the text on the clipboard and shows that it worked, `Feedback` asks if the answer helped, `Action` is a button for anything else.

## Usage

```tsx
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";
```

::example{id=chat-message-actions-basic}

## Anatomy

```tsx
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";
import { Icon } from "@rivetjs/kit/icon";
import { RotateCcw } from "lucide";

export default () => (
  <ChatMessageActions>
    <ChatMessageActions.Copy text="The ferry leaves at 7:40." />
    <ChatMessageActions.Feedback />
    <ChatMessageActions.Action aria-label="Write it again">
      <Icon icon={RotateCcw} size={16} />
    </ChatMessageActions.Action>
  </ChatMessageActions>
);
```

`ChatMessageActions.Root` is the same component as `ChatMessageActions`.

## Examples

### Did it help

`value` takes a signal, so the app can ask what was wrong after a thumb down. A second press takes the word back: `onChange` gets `null`.

::example{id=chat-message-actions-feedback}

### Copy only

::example{id=chat-message-actions-minimal}

### Custom Icons

::example{id=chat-message-actions-custom-icons}

## Customization

### Tailwind CSS

::example{id=chat-message-actions-custom-styles}

### Global CSS

```css
@layer components {
  .chat-message-actions {
    gap: 4px;
  }
  .chat-message-actions__action {
    color: var(--foreground);
  }
}
```

## Decisions

- If the browser refuses the clipboard, the text of the message is selected instead, ready for Ctrl+C or Cmd+C, and `failedLabel` is spoken.
- `text` may be a function: it is read at the press, so it can be the whole answer of a message that is still growing.

## Styling Reference

### CSS Classes

- `.chat-message-actions` - The row.
- `.chat-message-actions__action` - Every button.
- `.chat-message-actions__copy-icon`, `.chat-message-actions__copied-icon` - The two icons of `Copy`.
- `.chat-message-actions__feedback` - The two thumbs.

### Data Attributes

- `.chat-message-actions__action[data-copied]` - `Copy` has just worked.
- `.chat-message-actions__feedback[data-value]` - `up` or `down`.

## API Reference

See the [full module API](/api/rivetjs/ui/chat-message-actions/) for every named export.

### ChatMessageActions.Copy

::api{symbol="@rivetjs/ui/chat-message-actions#ChatMessageCopyProps"}

### ChatMessageActions.Feedback

::api{symbol="@rivetjs/ui/chat-message-actions#ChatMessageFeedbackProps"}

### ChatMessageActions.Action

Takes every [Button](/components/button/) prop. It is a small ghost button for one icon unless you say otherwise.

### Labels

`labels` of `Feedback`:

| Label   | Default                |
| ------- | ---------------------- |
| `group` | `"Did this help?"`     |
| `up`    | `"Good answer"`        |
| `down`  | `"Bad answer"`         |

## Accessibility

- The row is a group named "Message actions"; change it with `aria-label`.
- The thumbs are toggle buttons with `aria-pressed` in a group of their own.
- Give every `Action` with an icon an `aria-label`. `Copy` is named "Copy", then "Copied" while the check shows.
- With reduced motion the icons change without a hop.

## Related Components

- [ChatMessage](/components/chat-message/): the message above the row.
- [AnswerVersions](/components/answer-versions/): steps between several answers to one question.
- [CopyButton](/components/copy-button/): the same copy for a value outside a chat.
