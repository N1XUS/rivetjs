# libs/ui/src/components/agent-plan

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/agent-plan`: the steps an agent works through, with details, sub-steps and Retry. No cdk module: folding = ui `Disclosure`, bars = ui `ProgressBar`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                    | What                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `root.tsx`              | `AgentPlan` (draws all parts from `steps`) and `AgentPlan.Root` (draws its children). Start here |
| `header.tsx`            | Header, Title, Count, Indicator                                                                  |
| `progress.tsx`          | Progress: one bar per step                                                                       |
| `list.tsx`              | Content, List, Item                                                                              |
| `item-parts.tsx`        | inside an item: the line under the title, Retry                                                  |
| `status.ts`             | status of the plan and share of a step, from the steps                                           |
| `context.ts`            | what the root shares; `useAgentPlan`                                                             |
| `types.ts`, `labels.ts` | steps and statuses, shared prop types; words                                                     |

## Markup

```
[agent-plan]                   data-status; Disclosure, a plain div with isCollapsible={false}
  div.__bar
    Heading > Trigger          Title, Count, Indicator; [agent-plan-header]
    div.__action
  Progress                     ProgressBar
    span.__track               --agent-plan-steps
      span.__segment           data-status, --agent-plan-share, --agent-plan-index
  Content > ol[agent-plan-list]
    li[agent-plan-item]        data-status, data-detail, data-nested; tabindex=-1 while Retry can come
      span.__marker            RunMark, aria-hidden
      div.__item-text          title + status = one polite live region, only at the top level
      div.__fold               the detail; data-open, inert while closed
      div.__retry              data-open, inert while closed
      div.__fold               sub-steps or children
```

## Invariants

- No state of its own but folded or not: the app owns the run and passes statuses.
- Changes blend: the mark is one drawing, a detail that is text changes word by word (`CountLine`), each step fills its own bar. What folds away keeps its last words.
- Rows are drawn by id and read their step when needed. A row that reads the step object is made anew with each change, and its mark cannot move.
- Speech: "Create the sessions table, Done". Details and sub-steps stay silent.
- Retry folds away with the new status, so the focus goes to the item first.
- No running look built in: `<AgentPlan steps={…}><BorderBeam isActive={…} /></AgentPlan>`.

## Tests

- `libs/ui/tests/agent-plan.test.tsx`, `agent-plan.server.test.tsx`; ties of the stylesheets `libs/ui/tests/styles-split.test.ts`; production pages: ui-docs examples `agent-plan-*`.
