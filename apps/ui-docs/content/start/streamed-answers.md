---
title: Streamed answers
description: "Show the fields of an answer while a model is still writing them, and know when each one is finished."
template: guide
status: experimental
related: [components/streaming-text, components/chat-tool, components/selection-actions]
---

A model can answer with data instead of prose: a plan, the arguments of a tool, rows of a table. `@rivetjs/cdk/streamed-data` keeps such an answer while it arrives. Each field is a value of its own, and each says whether it can still change.

It works with [tetra-stream](https://www.npmjs.com/package/tetra-stream), which turns the stream into small patches.

```bash
npm install tetra-stream
```

## A card, field by field

::example{id=streamed-data-card}

`trip.value("title")` is `undefined` until the title begins, then grows. Only the element that reads it changes.

## Wait for a finished field

::example{id=streamed-data-email}

`ivo@example.co` is a valid address on its way to `ivo@example.com`. Before you act on a field, or show a number, ask `isComplete`.

## Rows of a table

::example{id=streamed-data-table}

A CSV answer is a list of rows, the first one with the names of the columns.

## With a server

Parse once on the server and send the patches; the browser gets no parser.

```ts
import { eventStreamResponse, toEventStream } from "tetra-stream/server";

export function POST(request: Request): Response {
  const batches = toEventStream(modelText(request), { format: "json", signal: request.signal });
  return eventStreamResponse(batches, {}, { signal: request.signal });
}
```

```ts
import { streamedData } from "@rivetjs/cdk/streamed-data";
import { fromSSE } from "tetra-stream/client";

const trip = streamedData<Trip>();
trip.follow(async (signal) => fromSSE(await fetch("/api/trip", { method: "POST", signal })));
```

## When it breaks

- `follow` never throws. It resolves with `"complete"`, `"stopped"` or `"error"`, and `state()` says the same.
- What has arrived stays, in every case. `error()` has the reason.
- A stream that ends without saying so counts as cut off.
- To go on from the break, send `trip.sequence` to your server and call `follow(source, { continues: true })`.

The full API is on the [Streamed data](site:cdk/foundations/streamed-data/) page.
