---
title: Streamed data
description: "A structured answer while it is being written: every field a value of its own that says when it is finished."
template: guide
status: experimental
related: [foundations/chat, foundations/text-transition]
---

`@rivetjs/cdk/streamed-data` holds an answer that is still being written: a plan, the arguments of a tool, rows of a table. It reads the patches of [tetra-stream](https://www.npmjs.com/package/tetra-stream), or of anything that sends the same shape.

```tsx check
import { streamedData, type StreamedSource } from "@rivetjs/cdk/streamed-data";

interface Trip {
  title: string;
  days: { plan: string; cost: number }[];
}

export function TripTitle(props: { ask: (signal: AbortSignal) => StreamedSource }) {
  const trip = streamedData<Trip>();
  return (
    <div>
      <h2>{trip.value("title") ?? "No trip yet"}</h2>
      <p>{trip.isComplete("days.0.cost") ? trip.value("days.0.cost") : "Counting"}</p>
      <button type="button" onClick={() => trip.follow(props.ask)}>
        Plan
      </button>
    </div>
  );
}
```

## Reading

| Call | Result |
| --- | --- |
| `value(path)` | The field, `undefined` until it begins. Its reader runs only when this field changes |
| `value()` | Everything that has arrived |
| `isComplete(path)` | The field cannot change any more |
| `isComplete()`, `state()` | The whole answer: `idle`, `streaming`, `complete`, `stopped`, `error` |
| `error()` | Why it broke off |

Paths have dots, as in the [store](site:docs/guides/state/stores/): `"days.0.plan"`.

## Following a source

- `follow(source)` starts over and resolves with the final state. It never throws, and a newer call ends an older one.
- A function as the source gets an `AbortSignal`: pass it to `fetch`. `stop()` aborts it.
- What has arrived stays after `stopped` and `error`.
- `follow(source, { continues: true })` goes on after `sequence`. Batches that came before are skipped, a gap is an error.
- `apply(batch)` takes one batch from a transport of your own.

An answer you have already: `streamedData(saved)` is complete from the start.
