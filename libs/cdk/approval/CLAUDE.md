# @rivetjs/cdk/approval

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Headless flow for a person who approves what an agent does: permission (approve / reject / request changes) or questions answered one per step.

## Entry points

- `@rivetjs/cdk/approval` → `index.tsx`: `createApproval(options)` → `Approval` (state readers `status()` `isSubmitting()` `isSettled()` `action()` `error()` `questions()` `step()` `question()` `isLastStep()` `answers()` `answer(id)` `isAnswered(id)`; actions `choose` `write` `goTo` `back` `next` `submit` `approve` `reject` `requestChanges`; `follow(root)`: run in a client effect), pure helpers `isApprovalSettled`, `isApprovalAnswered`, `approvalAnswerLabels`; types `ApprovalQuestion`, `ApprovalOption`, `ApprovalAnswer` (`{ values, custom? }`), `ApprovalAnswers`, `ApprovalStatus`, `ApprovalSettledStatus`, `ApprovalAction`.
- `status` / `answers` / `step`: value, accessor or two-way Signal, plus `default…` and `on…Change` (`../interactions/controllable.ts`).

## DOM contract (`follow(root)`)

- Root `[data-approval]`, `tabIndex={-1}`: takes focus when the card settles while focus was inside.
- Question `[data-approval-question="<id>"]`; inside it `[data-approval-focus]` with `tabIndex={-1}`: takes focus on a step change when focus was inside.
- Every question may stay in the DOM: not current = `inert`.

## Invariants

- Auto-advance (240 ms): single choice, never on the last question, never for a keyboard choice (arrow keys pick on every press). Not `=== "pointer"`: the click a label sends to its input is classified "virtual".
- Single choice: option and own text replace each other. Several: both count.
- An action that returns a promise = `"submitting"`; a rejection goes back to `"pending"` and sets `error()`; answers are locked meanwhile.
- Speech: `announceStatus` / `announceError` return the text; spoken once per change. `speak.ts` = lazy chunk with the live announcer, loaded at the first announcement.

## Layout

- Tests: `libs/cdk/tests/approval.test.ts`. Consumer: `@rivetjs/ui` `approval-card`. Docs: `apps/cdk-docs/content/foundations/approval.md`.
