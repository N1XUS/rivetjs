# @rivetjs/cdk/approval

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Headless flow for a person who approves what an agent does: permission (approve / reject / request changes) or questions answered one per step.

## Files

| File                  | What                                                                 |
| --------------------- | -------------------------------------------------------------------- |
| `create-approval.tsx` | `createApproval`: questions, steps, answers, the actions. Start here |
| `decision.tsx`        | the status; approve, reject, submit, undo, retry and their promises  |
| `follow.ts`           | focus that goes along with the step, speech                          |
| `answers.ts`          | pure: settled or not, answered or not, the answers as labels         |
| `speak.ts`            | the announcer, loaded with the first message                         |
| `types.ts`            | questions, answers, options, `Approval`                              |
| `index.tsx`           | exports                                                              |

## Entry points

- `@rivetjs/cdk/approval` → `index.tsx`: `createApproval(options)` → `Approval` (state readers `status()` `isSubmitting()` `isSettled()` `action()` `error()` `questions()` `step()` `question()` `actionDetail()` `isLastStep()` `answers()` `answer(id)` `isAnswered(id)`; actions `choose` `write` `goTo` `back` `next` `submit` `approve(detail?)` `reject` `requestChanges` `retry` `undo`; `follow(root)`: run in a client effect), pure helpers `isApprovalSettled`, `isApprovalAnswered`, `approvalAnswerLabels`; types `ApprovalQuestion`, `ApprovalOption`, `ApprovalAnswer` (`{ values, custom? }`), `ApprovalAnswers`, `ApprovalStatus`, `ApprovalSettledStatus`, `ApprovalAction`.
- `status` / `answers` / `step`: value, accessor or two-way Signal, plus `default…` and `on…Change` (`../interactions/controllable.ts`).

## Markup (read by `follow(root)`)

- Root `[data-approval]`, `tabIndex={-1}`: takes focus when the card settles while focus was inside.
- Question `[data-approval-question="<id>"]`; inside it `[data-approval-focus]` with `tabIndex={-1}`: takes focus on a step change when focus was inside.
- Every question may stay in the DOM: not current = `inert`.

## Invariants

- Auto-advance (240 ms): single choice, never on the last question, never for a keyboard choice (arrow keys pick on every press). Not `=== "pointer"`: the click a label sends to its input is classified "virtual".
- Single choice: option and own text replace each other. Several: both count.
- An action that returns a promise = `"submitting"`; a rejection goes back to `"pending"` and sets `error()`; answers are locked meanwhile.
- `undo()`: settled → `"pending"`, answers kept; `onUndo` may return a promise, a rejection leaves the decision and sets `error()`. `retry()` runs the last failed action with its `detail`.
- One promise at a time: `turn` in `decision.tsx` counts them, a late answer of an older one is ignored.
- `create-approval.tsx` and `decision.tsx` have no JSX: they create signals, and the compiler gives keys to signals only in `.tsx`.
- Speech: `announceStatus` / `announceError` return the text; spoken once per change. `speak.ts` = lazy chunk with the live announcer, loaded at the first announcement.

## Tests

- `libs/cdk/tests/approval.test.ts`. Consumer: `@rivetjs/ui` `approval-card`. Docs: `apps/cdk-docs/content/foundations/approval.md`.
