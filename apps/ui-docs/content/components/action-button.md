---
title: ActionButton
description: "A button that waits for an answer: its word changes, a circle goes round and runs into the tick."
template: reference
status: experimental
related: [components/button, components/morph-button, components/modal, components/alert-dialog]
---

Use it where a press starts a request and something else on the page ends it: the footer of a dialog, the end of a form. It keeps the width of its longest word, so nothing beside it moves.

[MorphButton](morph-button.md) does more on its own: a bar, a photo, a card at the end. Take that one when the button is the whole story.

## Usage

::example{id=modal-invite}

## Anatomy

```tsx
import { signal } from "@rivetjs/reactivity";
import { ActionButton } from "@rivetjs/ui/action-button";
import type { ActionButtonStatus } from "@rivetjs/ui/action-button";

export default () => {
  const status = signal<ActionButtonStatus>("idle");
  const save = async () => {
    status.set("pending");
    const answer = await fetch("/api/save", { method: "POST" }).catch(() => undefined);
    status.set(answer?.ok ? "done" : "failed");
  };
  return (
    <ActionButton status={status()} pendingLabel="Saving" doneLabel="Saved" onPress={save}>
      Save
    </ActionButton>
  );
};
```

An `icon` stands before the word; the circle and the tick take its place. Without one the place stays free.

## Styling Reference

- `.action-button` - The button, on top of `.button`. `[data-status]` is `idle`, `pending`, `done` or `failed`
- `.action-button__icon` - Icon, circle and tick, 16 px
- `.action-button__room` - As wide as the longest word

## API Reference

See the [full module API](/api/rivetjs/ui/action-button/). Every other prop is a [Button](button.md) prop.

| Prop           | Type                                        | Default       | Description                                      |
| -------------- | ------------------------------------------- | ------------- | ------------------------------------------------ |
| `children`     | `string`                                    | -             | The word on the button                           |
| `icon`         | `Content`                                   | -             | Before the word                                  |
| `status`       | `"idle" \| "pending" \| "done" \| "failed"` | `"idle"`      | While `pending` and `done` it cannot be pressed  |
| `pendingLabel` | `string`                                    | `"Working"`   | Word while the request is out                    |
| `doneLabel`    | `string`                                    | `"Done"`      | Word beside the tick, also spoken                |
| `failedLabel`  | `string`                                    | `"Try again"` | Word after a failure                             |

## Accessibility

- It stays focused while it waits (`aria-disabled`, not `disabled`), and screen readers hear the new word.
- Say why something failed next to what failed, in a `role="alert"`: the button only offers another try.
- Reduced motion: the words change at once and the circle stands still.
