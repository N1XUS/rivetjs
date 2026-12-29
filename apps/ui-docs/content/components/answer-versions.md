---
title: AnswerVersions
description: "Several answers to one question in one place: go back and forth between them, or ask for one more."
template: reference
status: experimental
related: [components/chat-message-actions, components/streaming-text, components/pagination]
---

Use it for an answer that was written again. Your app keeps the answers and says which one is shown. The way of the texts without a look is [`attachAnswerVersions`](https://cdk.rivetjs.severyn.pro/foundations/answer-versions/). For pages of a list use [Pagination](/components/pagination/).

## Usage

```tsx
import { AnswerVersions } from "@rivetjs/ui/answer-versions";
```

::example{id=answer-versions-basic}

## Anatomy

```tsx
import { AnswerVersions } from "@rivetjs/ui/answer-versions";

export default () => (
  <AnswerVersions count={2} onAgain={() => {}}>
    <AnswerVersions.Content>{(index) => ["Harbour Street.", "Mill Road."][index()]}</AnswerVersions.Content>
    <AnswerVersions.Again />
    <AnswerVersions.Pager />
  </AnswerVersions>
);
```

With a function as its child it draws the answer and puts the buttons below.

## Examples

### Controlled

::example{id=answer-versions-controlled}

### Custom Layout

`Again` and `Pager` take their place in a row of [ChatMessageActions](/components/chat-message-actions/).

::example{id=answer-versions-custom-layout}

### Languages

::example{id=answer-versions-languages}

## Customization

### Tailwind CSS

::example{id=answer-versions-custom-styles}

### Global CSS

```css
@layer components {
  .answer-versions__bar {
    margin-block-start: 4px;
  }

  .answer-versions__count {
    font-size: 12px;
  }
}
```

## Decisions

- Without `index` and `defaultIndex` the last answer is shown.
- For one more: add an answer, set `index` to it and `isPending` until it is written. The new text comes from the end.
- The arrows are not there while there is one answer.
- `index` outside of `count` shows the nearest answer.
- The content is not made again for another version: what your function reads from `index()` changes.
- See [the conversation](/components/terminal/#a-conversation-with-an-agent) with all six parts for an agent at work.

## Styling Reference

### CSS Classes

- `.answer-versions` - Answer and buttons.
- `.answer-versions__content` - The answer.
- `.answer-versions__bar` - The row below a function child.
- `.answer-versions__pager`, `.answer-versions__step`, `.answer-versions__count`, `.answer-versions__again` - The buttons.

### Data Attributes

- `.answer-versions__content[data-version]` - The version that is shown, from 0.

## API Reference

See the [full module API](/api/rivetjs/ui/answer-versions/) for every named export.

### AnswerVersions

| Prop            | Type                                            | Default      | Description                                                                                                              |
| --------------- | ----------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `count`         | `number`                                        | required     | How many answers there are.                                                                                              |
| `index`         | `number \| Signal<number> \| (() => number)`    | -            | The one that is shown, from 0: a value, an accessor or a two-way Signal.                                                 |
| `defaultIndex`  | `number`                                        | the last one | The one shown at the start                                                                                               |
| `onIndexChange` | `(index: number) => void`                       | -            | Another version is shown                                                                                                 |
| `onAgain`       | `() => void`                                    | -            | "Write again" was pressed: ask the model, add an answer, show it. Without it there is no such button.                    |
| `isPending`     | `boolean`                                       | -            | An answer is being written: "Write again" waits.                                                                         |
| `labels`        | `Partial<AnswerVersionsLabels>`                 | -            | The words, see Labels                                                                                                    |
| `children`      | `Content \| ((index: () => number) => Content)` | -            | A function draws one answer, the buttons stand below it. Or the parts: `AnswerVersions.Content`, then a row of your own. |

### Parts

| Part      | Props                               | Description                                |
| --------- | ----------------------------------- | ------------------------------------------ |
| `Content` | `children` or `(index) => Content`  | The answer                                 |
| `Pager`   | `div` attributes                    | Two arrows and "2 of 3"                    |
| `Again`   | [Button](/components/button/) props | Asks for one more, waits while `isPending` |

### useAnswerVersions

Inside an `AnswerVersions`: `index()`, `count()`, `previous()`, `next()` and `again()`.

### Labels

| Label                   | Default                            | Description                    |
| ----------------------- | ---------------------------------- | ------------------------------ |
| `pager`                 | "Versions of this answer"          | Name of the two arrows' group  |
| `previous`, `next`      | "Previous version", "Next version" | The arrows                     |
| `count(version, count)` | "2 of 3"                           | Between them; `version` from 1 |
| `again`                 | "Write again"                      | The button                     |

## Accessibility

- The arrows are a named group of buttons. The count is spoken when it changes.
- The copy that leaves is hidden from screen readers.
- With reduced motion the text changes in place.
- Right to left the texts and arrows go the other way.

## Related Components

- [ChatMessageActions](/components/chat-message-actions/) - copy, thumbs and more
- [Pagination](/components/pagination/) - pages of a list
- [RunNotice](/components/run-notice/) - when an answer breaks off
