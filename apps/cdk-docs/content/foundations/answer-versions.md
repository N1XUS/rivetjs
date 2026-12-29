---
title: Answer versions
description: "One of several texts in the same place: the old one leaves to one side, the next one comes from the other."
template: guide
status: experimental
related: [foundations/gestures, foundations/text-transition]
---

`attachAnswerVersions` moves a text that is replaced by another version of it, and what stands below. For a styled one with buttons, use [`AnswerVersions`](https://ui.rivetjs.severyn.pro/components/answer-versions/) from `@rivetjs/ui`.

## Attach

```tsx check
import { attachAnswerVersions, type AnswerVersionsController } from "@rivetjs/cdk/answer-versions";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";

export function Answer(props: { answers: string[] }) {
  const root = ref<HTMLDivElement>();
  const view = ref<HTMLDivElement>();
  const index = signal(0);
  let versions: AnswerVersionsController | undefined;
  const next = () => {
    (versions ??= attachAnswerVersions(root()!, view()!)).before(1);
    index.set((index() + 1) % props.answers.length);
  };
  onCleanup(() => versions?.destroy());
  return (
    <div ref={root} style={{ position: "relative" }}>
      <div ref={view}>{props.answers[index()]}</div>
      <button onClick={next}>Next</button>
    </div>
  );
}
```

`root` is positioned and holds `view` with the text, and whatever stands below it.

## Controller

| Member        | Behavior                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `before(way)` | Call it right before the text changes, in the same task. `1` for a later version, `-1` for an earlier one. Several calls in one task are one change. |
| `destroy()`   | Ends what still moves.                                                                                                                               |

The old text is a copy without ids that cannot be reached; it leaves in 90 ms, before the next one can be read. A change halfway goes on from the place and speed of what stands below. Right to left the ways are turned round. With reduced motion, or out of view, nothing moves.
