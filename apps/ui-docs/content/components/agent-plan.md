---
title: AgentPlan
description: "The steps an agent works through: pending, running, done and failed, with details and retry."
template: reference
status: experimental
related: [components/approval-card, components/border-beam, components/chain-of-thought, components/chat-tool, components/progress-bar, showcase/voice]
---

Use an agent plan to show work that takes several steps: what is done, what runs now, and where the person is needed. Pass the steps as data and change them as the agent goes on. For the thoughts behind one answer use [ChainOfThought](/components/chain-of-thought/).

## Usage

::example{id=agent-plan-basic}

## Anatomy

With `steps` the plan renders its header, progress bar and list.

```tsx
import { AgentPlan } from "@rivetjs/ui/agent-plan";

export default () => (
  <AgentPlan
    title="Release version 4.2"
    steps={[
      { id: "test", title: "Run the tests", status: "done" },
      { id: "publish", title: "Publish to the registry", status: "running", detail: "4 of 6 packages" },
    ]}
  />
);
```

Or write the parts yourself. Pass `completed` and `total` for the header text and the progress bar.

```tsx
import { AgentPlan } from "@rivetjs/ui/agent-plan";

export default () => (
  <AgentPlan completed={1} total={2} status="running">
    <AgentPlan.Header>Release version 4.2</AgentPlan.Header>
    <AgentPlan.Progress />
    <AgentPlan.Content>
      <AgentPlan.List>
        <AgentPlan.Item title="Run the tests" status="done" />
        <AgentPlan.Item title="Publish to the registry" status="running" />
      </AgentPlan.List>
    </AgentPlan.Content>
  </AgentPlan>
);
```

## Examples

### Retry

Use `onRetry` when a failed step can run again. The button is there only while the step is failed.

::example{id=agent-plan-retry}

### From parts

Use parts when a step holds its own content, such as a button. `isCollapsible={false}` keeps the plan open.

::example{id=agent-plan-parts}

## With other components

### Wait for a person

Give a step the status `waiting` while an [ApprovalCard](/components/approval-card/) is open, and go on in its `onApprove`.

::example{id=agent-plan-approval}

### Running light

The plan has no running look of its own. Put a [BorderBeam](/components/border-beam/) inside and bind `isActive`. Let it rest while the plan waits for the person, so that a moving light always means "working".

## Styling Reference

### CSS Classes

- `.agent-plan` - The card; declares the variables.
- `.agent-plan__header`, `.agent-plan__title`, `.agent-plan__count`, `.agent-plan__indicator` - The header.
- `.agent-plan__progress`, `.agent-plan__track` - The progress bar with one segment per step.
- `.agent-plan__content`, `.agent-plan__list` - The steps.
- `.agent-plan__item`, `.agent-plan__item-title`, `.agent-plan__item-status`, `.agent-plan__detail`, `.agent-plan__item-content`, `.agent-plan__retry` - One step.
- `.agent-plan__marker`, `.agent-plan__mark` - The status icon; all five lie on top of each other and cross-fade.

### Data Attributes

- `[data-status]` - On the plan and on every step: `pending`, `running`, `waiting`, `done` or `failed`.
- `.agent-plan__item[data-nested="true"]` - A sub-step.
- `.agent-plan__mark[data-active="true"]` - The icon that shows.

### CSS Variables

| Variable               | Default               | Description                                 |
| ---------------------- | --------------------- | ------------------------------------------- |
| `--agent-plan-radius`  | theme `--radius-3xl`  | Corner of the card. Rows get a matching one |
| `--agent-plan-padding` | `calc(--spacing * 2)` | Space at the edge and inside every row      |
| `--agent-plan-steps`   | from `total`          | Segments of the progress bar                |

## API Reference

See the [full module API](/api/rivetjs/ui/agent-plan/) for every named export.

### AgentPlan

::api{symbol="@rivetjs/ui/agent-plan#AgentPlanRootProps"}

Without `status`, a failed or waiting step sets the status of the plan, then a running one. The plan is done once every step is. `agentPlanStatus(steps)` gives the same answer to your own code.

### AgentPlanStep

| Field    | Type                                                        | Description                                               |
| -------- | ----------------------------------------------------------- | --------------------------------------------------------- |
| `id`     | `string`                                                    | Keeps the row while the data changes                      |
| `title`  | `string`                                                    | What the step does                                        |
| `status` | `"pending" \| "running" \| "waiting" \| "done" \| "failed"` | Sets icon, text and colour                                |
| `detail` | `string`                                                    | One line under the title                                  |
| `steps`  | `AgentPlanStep[]`                                           | Sub-steps, shown while the step runs, waits or has failed |

### AgentPlan.Item

::api{symbol="@rivetjs/ui/agent-plan#AgentPlanItemProps"}

### Other parts

| Part       | Props                     | Description                                           |
| ---------- | ------------------------- | ----------------------------------------------------- |
| `Header`   | `children`, `level` (`3`) | Title and "3 of 6"; folds the list unless turned off  |
| `Progress` | `class`                   | [ProgressBar](/components/progress-bar/) in segments  |
| `Content`  | `children`                | The part that folds                                   |
| `List`     | `ol` attributes           | Holds the steps. Inside a step it holds its sub-steps |

### Labels

`labels` takes any of `progress(done, total)`, `progressBar`, `attention`, `retry`, `pending`, `running`, `waiting`, `done` and `failed`.

## Accessibility

- Every step has its status as text, not only as an icon and a colour. "Waiting for you" and "Failed" are visible; the others are for screen readers.
- When a step changes, its title and new status are spoken politely. Details and sub-steps stay silent.
- After Retry, focus moves to the step, because the button goes away.
- The header is a heading with a button that has `aria-expanded`.
- With reduced motion nothing moves. The running step still shows by its icon and weight.

## Related Components

- [ApprovalCard](/components/approval-card/)
- [BorderBeam](/components/border-beam/)
- [ChainOfThought](/components/chain-of-thought/)
- [ProgressBar](/components/progress-bar/)
