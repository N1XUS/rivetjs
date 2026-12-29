# libs/cdk/streamed-data

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/streamed-data`: a structured answer while it arrives. Docs: `apps/cdk-docs/content/foundations/streamed-data.md`, guide `apps/ui-docs/content/start/streamed-answers.md`.

- `streamedData<T>(initial?)` → `value(path?)`, `isComplete(path?)`, `state()`, `error()`, `sequence`, `follow(source, { continues })`, `apply(batch)`, `stop()`, `reset()`.
- Batches of `tetra-stream` by shape (`StreamedBatch`), no import, no peer. One write per batch.
- Data and status are two stores (`@rivetjs/reactivity/store`); a status key is the whole JSON pointer with dots escaped, so it is one key.
- `follow` never throws; a newer `follow` or `stop()` makes an older one resolve `"stopped"`. End without a terminal batch = `"error"`.
- A batch seen before is skipped, a gap is an error.

Tests: `libs/cdk/tests/streamed-data.test.ts`.
