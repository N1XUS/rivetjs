---
title: Subagents
description: "Several helpers at work at the same time, each with its own words. The card folds when all of them are done."
template: reference
status: experimental
related: [components/agent-plan, components/chain-of-thought, components/terminal]
---

Use it when an agent hands work to several others at once. Steps that follow one another are an [AgentPlan](/components/agent-plan/), the thoughts behind one answer a [ChainOfThought](/components/chain-of-thought/).

## Usage

```tsx
import { Subagents } from "@rivetjs/ui/subagents";
```

::example{id=subagents-basic}

## Anatomy

```tsx
import { Subagents } from "@rivetjs/ui/subagents";

export default () => (
  <Subagents agents={[{ id: "flats", name: "Flats", status: "running", detail: "Reading 40 listings" }]}>
    <Subagents.Header>
      <Subagents.Title />
      <Subagents.Count />
    </Subagents.Header>
    <Subagents.List>{({ agent }) => <Subagents.Item agent={agent()} />}</Subagents.List>
  </Subagents>
);
```

Without children the head gets its mark, title and count.

| Field    | Type                                                        | Description                          |
| -------- | ----------------------------------------------------------- | ------------------------------------ |
| `id`     | `string`                                                    | Keeps the row while the data changes |
| `name`   | `string`                                                    | Who it is                            |
| `status` | `"pending" \| "running" \| "waiting" \| "done" \| "failed"` | The same five as in `AgentPlan`      |
| `detail` | `string`                                                    | What it does now, or what it found   |

## Examples

### Try again

`onRetry` puts a button into the row of a helper that failed.

::example{id=subagents-retry}

### States

::example{id=subagents-states}

### Controlled

::example{id=subagents-controlled}

### Custom Item

::example{id=subagents-custom-item}

### Custom Layout

::example{id=subagents-custom-layout}

### Languages

::example{id=subagents-languages}

## Customization

### Tailwind CSS

::example{id=subagents-custom-styles}

### Global CSS

```css
@layer components {
  .subagents {
    --subagents-radius: 12px;
  }

  .subagents__item {
    min-height: 48px;
  }
}
```

## Decisions

- It opens when the first one begins, and folds 1.5 s after the last one is done. A press on the head in the meantime wins.
- With one that failed or waits it stays open and says "Needs you", but only when nobody else is still at work.
- The words of the head come from `subagentsStatus(agents)`, which you can call too.
- See [the conversation](/components/terminal/#a-conversation-with-an-agent) with all six parts for an agent at work.

## Styling Reference

### CSS Classes

- `.subagents` - The card.
- `.subagents__header`, `.subagents__title`, `.subagents__count`, `.subagents__indicator` - The head.
- `.subagents__list`, `.subagents__item`, `.subagents__name`, `.subagents__detail`, `.subagents__retry` - The helpers.
- `.run-mark` - The ring and its sign.

### CSS Variables

| Variable             | Default                            | Description        |
| -------------------- | ---------------------------------- | ------------------ |
| `--subagents-radius` | theme `--radius-3xl`, 32px at most | Corner of the card |
| `--run-mark-size`    | `20px`                             | Size of the ring   |

### Data Attributes

- `[data-status]` - On the card and on each helper: `pending`, `running`, `waiting`, `done` or `failed`.

## API Reference

See the [full module API](/api/rivetjs/ui/subagents/) for every named export.

### Subagents

| Prop              | Type                                            | Default                             | Description                                                          |
| ----------------- | ----------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `id`              | `string`                                        | -                                   | Id of the card                                                       |
| `agents`          | `readonly Subagent[]`                           | required                            | The helpers                                                          |
| `title`           | `string`                                        | the label of how they stand         | Words of the head.                                                   |
| `onRetry`         | `(agent: Subagent) => void`                     | -                                   | Shows "Try again" at a helper that failed.                           |
| `isExpanded`      | `boolean \| Signal<boolean> \| (() => boolean)` | -                                   | Open or folded: a value, an accessor or a two-way Signal.            |
| `defaultExpanded` | `boolean`                                       | `true`                              | Open at the start.                                                   |
| `isAutoFolding`   | `boolean`                                       | `true`                              | Opens when they begin and folds a moment after the last one is done. |
| `labels`          | `Partial<SubagentsLabels>`                      | -                                   | The words, see Labels                                                |
| `children`        | `Content`                                       | Subagents.Header and Subagents.List | Your own arrangement of the parts                                    |

### Subagents.List

| Prop       | Type                                     | Default | Description                                                                                     |
| ---------- | ---------------------------------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `children` | `(state: SubagentsItemState) => Content` | -       | How one helper is drawn: `(state) => <Subagents.Item agent={state.agent()}>…</Subagents.Item>`. |

The function child gets `agent()` and `retry()`.

### Subagents.Item

| Prop       | Type       | Default  | Description                                                                                                                |
| ---------- | ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| `agent`    | `Subagent` | required | The helper of this row                                                                                                     |
| `action`   | `Content`  | -        | Content at the end of the row, such as a time or a button. JSX goes in as a function: `action={() => <span>2 min</span>}`. |
| `children` | `Content`  | -        | Content below the words, such as links to what was found.                                                                  |

### Other parts

| Part     | Props                     | Description                     |
| -------- | ------------------------- | ------------------------------- |
| `Header` | `children`, `level` (`3`) | Button that folds the list      |
| `Title`  | `span` attributes         | Words for how all of them stand |
| `Count`  | `span` attributes         | "2 of 3"                        |

### useSubagents

Inside a `Subagents`: `agents()`, `status()`, `done()`, `total()`, `title()` and `isExpanded()`.

### Labels

| Label                                     | Default                                                                 | Description                        |
| ----------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| `pending`, `running`, `attention`, `done` | "Helpers are ready", "Helpers at work", "Needs you", "Helpers finished" | Head without `title`               |
| `count(done, total)`                      | "2 of 3"                                                                | End of the head                    |
| `retry`                                   | "Try again"                                                             | Button at a helper that failed     |
| `statuses`                                | "Not started", "Working", "Waiting for you", "Done", "Failed"           | Words of a helper without `detail` |

## Accessibility

- The head is a heading with a button that has `aria-expanded`, the helpers are a list.
- How it ended is spoken once. The steps in between are not.
- After "Try again" the focus stays at the helper, because the button leaves.
- With reduced motion words change in place, and the rings turn slowly.

## Related Components

- [AgentPlan](/components/agent-plan/) - steps one after the other
- [ChainOfThought](/components/chain-of-thought/) - what one of them thinks
- [Terminal](/components/terminal/) - what a command prints
