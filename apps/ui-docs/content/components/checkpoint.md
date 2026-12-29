---
title: Checkpoint
description: "A point in a conversation one can go back to. Later messages are set aside and can be brought back."
template: reference
status: experimental
related: [components/chat-conversation, components/separator, components/undo-bar]
---

Put it where the state of the work was saved, with the later messages inside. Going back folds them under its line. A line between messages that does nothing is a [Separator](/components/separator/).

## Usage

```tsx
import { Checkpoint } from "@rivetjs/ui/checkpoint";
```

::example{id=checkpoint-basic}

## Anatomy

```tsx
import { Checkpoint } from "@rivetjs/ui/checkpoint";

export default () => (
  <Checkpoint count={3} time="14:02">
    <Checkpoint.Line>
      <Checkpoint.Text />
      <Checkpoint.Action />
    </Checkpoint.Line>
    <Checkpoint.Later>Later messages</Checkpoint.Later>
  </Checkpoint>
);
```

`Checkpoint.Line` without children has a flag, the text and the button. Checkpoints can stand in the `Later` of another one.

## Examples

### Controlled

::example{id=checkpoint-controlled}

### Custom Layout

::example{id=checkpoint-custom-layout}

### Languages

::example{id=checkpoint-languages}

## Customization

### Tailwind CSS

::example{id=checkpoint-custom-styles}

### Global CSS

```css
@layer components {
  .checkpoint__line {
    min-height: 48px;
  }
}
```

## Decisions

- Nothing is deleted. The later messages stay in the page, folded and out of reach, until your app takes them out.
- Files and the memory of the model are your app's work: do it in `onBackChange`. If it can fail, hold `isBack` yourself and set it when it went well.
- Take the messages out of the page when the next message is sent: from then on they cannot be brought back.
- See [the conversation](/components/terminal/#a-conversation-with-an-agent) with all six parts for an agent at work.

## Styling Reference

### CSS Classes

- `.checkpoint` - Line and later messages.
- `.checkpoint__line`, `.checkpoint__icon`, `.checkpoint__text`, `.checkpoint__action` - The line.
- `.checkpoint__later`, `.checkpoint__messages` - What folds.

### Data Attributes

- `[data-back="true"]` - The later messages are set aside.

## API Reference

See the [full module API](/api/rivetjs/ui/checkpoint/) for every named export.

### Checkpoint

| Prop           | Type                                            | Default         | Description                                                                                               |
| -------------- | ----------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------- |
| `time`         | `Date \| number \| string`                      | -               | When it was saved: a moment, or a text of yours.                                                          |
| `timeZone`     | `string`                                        | -               | Time zone of `time`. Give it when the server draws the page: it may stand in another one than the reader. |
| `count`        | `number`                                        | -               | How many messages came later.                                                                             |
| `isBack`       | `boolean \| Signal<boolean> \| (() => boolean)` | -               | The later messages are set aside: a value, an accessor or a two-way Signal.                               |
| `defaultBack`  | `boolean`                                       | -               | Set aside at the start                                                                                    |
| `onBackChange` | `(isBack: boolean) => void`                     | -               | Gone back (`true`) or brought back                                                                        |
| `labels`       | `Partial<CheckpointLabels>`                     | -               | The words, see Labels                                                                                     |
| `children`     | `Content`                                       | Checkpoint.Line | `Checkpoint.Line`, then the later messages in `Checkpoint.Later`.                                         |

### Parts

| Part     | Props                               | Description                             |
| -------- | ----------------------------------- | --------------------------------------- |
| `Line`   | `div` attributes                    | The line                                |
| `Text`   | `span` attributes                   | When it was saved, or what is set aside |
| `Action` | [Button](/components/button/) props | Goes back, then brings back             |
| `Later`  | `div` attributes                    | The later messages                      |

### useCheckpoint

Inside a `Checkpoint`: `isBack()`, `text()`, `goBack()` and `bringBack()`.

### Labels

| Label                 | Default                      | Description                                             |
| --------------------- | ---------------------------- | ------------------------------------------------------- |
| `saved(time)`         | "Saved at 14:02"             | `time` is written for the locale, a text stays as it is |
| `aside(count)`        | "3 messages set aside"       | After going back                                        |
| `goBack`, `bringBack` | "Go back here", "Bring back" | The button                                              |

## Accessibility

- The text is a `status`: that messages were set aside is spoken.
- The button stays the same element, so the focus stays on it.
- Messages that are set aside cannot be reached by keyboard or screen reader.
- With reduced motion they are gone at once.

## Related Components

- [ChatConversation](/components/chat-conversation/) - the list around it
- [UndoBar](/components/undo-bar/) - takes back one deletion, with a clock
