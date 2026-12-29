---
title: RunNotice
description: "Why an answer broke off, in one line with one button: stopped, offline, at a limit or failed."
template: reference
status: experimental
related: [components/streaming-text, components/alert, components/answer-versions]
---

Put it below an answer that is still being written. It comes out from under the text when the answer breaks off and folds back when it goes on. For a message about the whole page use [Alert](/components/alert/).

## Usage

```tsx
import { RunNotice } from "@rivetjs/ui/run-notice";
```

::example{id=run-notice-basic}

## Anatomy

```tsx
import { RunNotice } from "@rivetjs/ui/run-notice";

export default () => (
  <RunNotice reason="stopped" onAction={() => {}}>
    <RunNotice.Mark />
    <RunNotice.Text />
    <RunNotice.Action />
  </RunNotice>
);
```

Without children all three are there. Leave it in the page all the time and set `reason` when something happens: `undefined` folds it.

| Reason     | Words                       | Button                     |
| ---------- | --------------------------- | -------------------------- |
| `stopped`  | "You stopped here"          | "Continue"                 |
| `offline`  | "Connection lost"           | "Try now"                  |
| `restored` | "Connected again"           | none                       |
| `limit`    | "Limit reached until 14:05" | none without `actionLabel` |
| `failed`   | "Something broke"           | "Try again"                |

## Examples

### Reasons

::example{id=run-notice-reasons}

### Limit

::example{id=run-notice-limit}

### Custom Layout

::example{id=run-notice-custom-layout}

### Languages

::example{id=run-notice-languages}

## Customization

### Tailwind CSS

::example{id=run-notice-custom-styles}

### Global CSS

```css
@layer components {
  .run-notice__line {
    padding-block-start: 8px;
  }

  .run-notice__text {
    font-weight: 400;
  }
}
```

## Decisions

- Going on from the same word is your app's work: send the text that is there, and append what comes. [StreamingText](/components/streaming-text/) shows the new letters only.
- It keeps its last words while it folds.
- A limit has no button by itself: only your app knows what else there is. Give it `actionLabel`, such as "Use Quick".
- Show `"restored"` for a second after `"offline"`, then set `undefined`.
- See [the conversation](/components/terminal/#a-conversation-with-an-agent) with all six parts for an agent at work.

## Styling Reference

### CSS Classes

- `.run-notice` - Folds and unfolds.
- `.run-notice__line`, `.run-notice__text`, `.run-notice__action` - The line.
- `.run-mark` - The sign at its start.

### CSS Variables

| Variable          | Default | Description      |
| ----------------- | ------- | ---------------- |
| `--run-mark-size` | `20px`  | Size of the sign |

### Data Attributes

- `[data-open="true"]` - There is a reason.
- `[data-reason]` - Which one; the last one while it folds.

## API Reference

See the [full module API](/api/rivetjs/ui/run-notice/) for every named export.

### RunNotice

| Prop          | Type                                | Default                                             | Description                                                                                                |
| ------------- | ----------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `reason`      | `RunNoticeReason \| undefined`      | -                                                   | Why it broke off. Nothing: the answer goes on, the line is folded away.                                    |
| `until`       | `Date \| number \| string`          | -                                                   | When the limit ends: a moment, or a text of yours.                                                         |
| `timeZone`    | `string`                            | -                                                   | Time zone of `until`. Give it when the server draws the page: it may stand in another one than the reader. |
| `onAction`    | `(reason: RunNoticeReason) => void` | -                                                   | The button was pressed. Set `reason` to nothing when the answer goes on.                                   |
| `actionLabel` | `string`                            | -                                                   | Words of the button for this reason, such as "Use Quick" at a limit.                                       |
| `labels`      | `Partial<RunNoticeLabels>`          | -                                                   | The words, see Labels                                                                                      |
| `children`    | `Content`                           | RunNotice.Mark, RunNotice.Text and RunNotice.Action | Your own arrangement of the parts                                                                          |

### Parts

| Part     | Props                               | Description                                                      |
| -------- | ----------------------------------- | ---------------------------------------------------------------- |
| `Mark`   | `class`                             | The sign                                                         |
| `Text`   | `span` attributes                   | The words; children replace them                                 |
| `Action` | [Button](/components/button/) props | The one button. An `onPress` of yours runs instead of `onAction` |

### useRunNotice

Inside a `RunNotice`: `reason()`, `isOpen()`, `text()`, `actionLabel()` and `act()`.

### Labels

| Label                                      | Default                     | Description                                              |
| ------------------------------------------ | --------------------------- | -------------------------------------------------------- |
| `stopped`, `offline`, `failed`, `restored` | see the table above         | Words for a reason                                       |
| `limit(until)`                             | "Limit reached until 14:05" | `until` is written for the locale, a text stays as it is |
| `actions`                                  | see the table above         | Words of the button by reason                            |

## Accessibility

- It is a `status`: new words are spoken politely.
- When the line folds with the focus on its button, the focus goes to the notice and not to the start of the page.
- While it is folded nothing in it can be reached.
- With reduced motion it is there at once.

## Related Components

- [Alert](/components/alert/) - a message with a title
- [AnswerVersions](/components/answer-versions/) - another answer instead of the rest
- [StreamingText](/components/streaming-text/) - the text above it
