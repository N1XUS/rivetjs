---
title: AgentPlan
description: "The steps an agent works through: pending, running, done and failed, with details and retry."
template: reference
status: experimental
related: [components/approval-card, components/border-beam, components/chain-of-thought, components/chat-tool, components/progress-bar, showcase/voice]
---

Use an agent plan to show work that takes several steps: what is done, what runs now, and where the person is needed. Pass the steps as data and change them as the agent goes on. For the thoughts behind one answer use [ChainOfThought](/components/chain-of-thought/).

## Usage

```tsx
import { AgentPlan } from "@rivetjs/ui/agent-plan";
```

::example{id=agent-plan-basic}

## Anatomy

`AgentPlan` draws its header, a bar per step and the list from `title` and `steps`. For your own layout, start with `AgentPlan.Root` and place the parts. The parts read the same data.

```tsx
import { AgentPlan } from "@rivetjs/ui/agent-plan";

export default () => (
  <AgentPlan.Root title="Release version 4.2" steps={[{ id: "test", title: "Run the tests", status: "running" }]}>
    <AgentPlan.Header>
      <AgentPlan.Title />
      <AgentPlan.Count />
      <AgentPlan.Indicator />
    </AgentPlan.Header>
    <AgentPlan.Progress />
    <AgentPlan.Content>
      <AgentPlan.List>{(step) => <AgentPlan.Item step={step()} />}</AgentPlan.List>
    </AgentPlan.Content>
  </AgentPlan.Root>
);
```

| Field      | Type                                                        | Description                                                       |
| ---------- | ----------------------------------------------------------- | ----------------------------------------------------------------- |
| `id`       | `string`                                                    | Keeps the row while the data changes                              |
| `title`    | `string`                                                    | What the step does                                                |
| `status`   | `"pending" \| "running" \| "waiting" \| "done" \| "failed"` | Sets mark, text and colour                                        |
| `detail`   | `string`                                                    | One line under the title. Digits that change roll                 |
| `progress` | `number`                                                    | Share of the step that is done, 0 to 1. Default: its sub-steps     |
| `steps`    | `AgentPlanStep[]`                                           | Sub-steps, shown while the step runs, waits or has failed         |

## Examples

### Controlled

`isExpanded` takes a signal. `action` puts a control of yours next to the title, outside the button that folds the list.

::example{id=agent-plan-controlled}

### Retry

With `onRetry` a failed step gets a button. It gives way to the running mark, and the numbers in the detail keep their place.

::example{id=agent-plan-retry}

### Custom Item

`AgentPlan.List` takes a function that draws one step. `marker` replaces the mark; `defaultChildren()` in it is ours.

::example{id=agent-plan-custom-item}

### Custom Layout

Without `steps`, write the items yourself and pass `completed` and `total` for the header and the bars. `isCollapsible={false}` keeps the plan open.

::example{id=agent-plan-parts}

### Wait for a person

Give a step the status `waiting` while an [ApprovalCard](/components/approval-card/) is open, and go on in its `onApprove`.

::example{id=agent-plan-approval}

## Customization

### Tailwind CSS

::example{id=agent-plan-custom-styles}

### Global CSS

```css
@layer components {
  .agent-plan {
    --agent-plan-radius: 12px;
    --agent-plan-bar: 6px;
  }
  .agent-plan__item-title {
    font-weight: 500;
  }
}
```

## Decisions

- The status of the plan comes from its steps: a failed or waiting step wins, then a running one. The plan is done once every step is. `agentPlanStatus(steps)` gives the same answer to your own code.
- While a step waits or has failed, the header says "Needs you" in place of the count.
- The bars turn green only when the whole plan is done, one after the other.
- Nothing moves in the first picture, whatever its state.
- The plan has no running light of its own. Put a [BorderBeam](/components/border-beam/) inside and bind `isActive`; let it rest while the plan waits for the person.

## Styling Reference

### CSS Classes

- `.agent-plan` - The card; declares the variables.
- `.agent-plan__bar`, `.agent-plan__action` - The header with your control beside it.
- `.agent-plan__heading`, `.agent-plan__header`, `.agent-plan__title`, `.agent-plan__count`, `.agent-plan__indicator` - The header.
- `.agent-plan__progress`, `.agent-plan__track`, `.agent-plan__segment` - One bar per step.
- `.agent-plan__content`, `.agent-plan__list` - The steps.
- `.agent-plan__item`, `.agent-plan__item-title`, `.agent-plan__item-status`, `.agent-plan__detail`, `.agent-plan__retry`, `.agent-plan__item-content` - One step.
- `.agent-plan__marker` - The place of the mark.

### CSS Variables

| Variable               | Default               | Description                                 |
| ---------------------- | --------------------- | ------------------------------------------- |
| `--agent-plan-radius`  | theme `--radius-3xl`  | Corner of the card. Rows get a matching one |
| `--agent-plan-padding` | `calc(--spacing * 2)` | Space at the edge and inside every row      |
| `--agent-plan-bar`     | `calc(--spacing * 1)` | Height of the bars                          |
| `--agent-plan-marker`  | `calc(--spacing * 5)` | Size of the marks                           |

### Data Attributes

- `[data-status]` - On the plan, every step and every bar: `pending`, `running`, `waiting`, `done` or `failed`.
- `.agent-plan__item[data-nested="true"]` - A sub-step.

## API Reference

See the [full module API](/api/rivetjs/ui/agent-plan/) for every named export.

### AgentPlan

Takes every prop of `AgentPlan.Root`, `showProgress` (`true`) and extra `children`, such as a `BorderBeam`.

### AgentPlan.Root

::api{symbol="@rivetjs/ui/agent-plan#AgentPlanRootProps"}

### AgentPlan.Item

::api{symbol="@rivetjs/ui/agent-plan#AgentPlanItemProps"}

### Other parts

| Part        | Props                                               | Description                                                                          |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `Header`    | `children`, `action`, `level` (`3`), `headingClass` | The button that folds the list; `action` stands beside it                            |
| `Title`     | `span` attributes                                   | The title of the plan                                                                |
| `Count`     | `span` attributes                                   | "3 of 6", "Needs you" or "Done"                                                      |
| `Indicator` | `span` attributes                                   | The chevron                                                                          |
| `Progress`  | `div` attributes                                    | The bars                                                                             |
| `Content`   | `div` attributes                                    | The part that folds                                                                  |
| `List`      | `ol` attributes, `children`                         | One item per step, or your function. Inside an item it holds the sub-steps           |

`useAgentPlan()` returns `status()`, `completed()`, `total()` and `steps()` inside the plan. Outside it throws.

### Labels

| Label         | Default                               |
| ------------- | ------------------------------------- |
| `progress`    | `(done, total) => "3 of 6"`           |
| `progressBar` | `"Plan progress"`                     |
| `attention`   | `"Needs you"`                         |
| `retry`       | `"Retry"`                             |
| `pending`     | `"Not started"`                       |
| `running`     | `"Running"`                           |
| `waiting`     | `"Waiting for you"`                   |
| `done`        | `"Done"`                              |
| `failed`      | `"Failed"`                            |

## Accessibility

- Every step has its status as text, not only as a mark and a colour. "Waiting for you" and "Failed" are visible; the others are for screen readers.
- When a step changes, its title and new status are spoken politely. Details and sub-steps stay silent.
- After Retry, focus moves to the step, because the button goes away.
- The header is a heading with a button that has `aria-expanded`.
- With reduced motion nothing moves. The running step still shows by its mark and weight.

## Related Components

- [ApprovalCard](/components/approval-card/): the question a waiting step asks.
- [ChainOfThought](/components/chain-of-thought/): what went through one answer.
- [Subagents](/components/subagents/): several agents at work side by side.
- [ProgressBar](/components/progress-bar/): one amount instead of steps.
- [BorderBeam](/components/border-beam/): light around a card that is at work.
