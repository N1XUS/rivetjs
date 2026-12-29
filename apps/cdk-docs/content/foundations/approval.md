---
title: Approval
description: "Questions, answers and steps for a person who approves what an agent does."
template: guide
status: experimental
related: [foundations/chat, foundations/announcements, components/radio-group, components/checkbox-group]
---

`@rivetjs/cdk/approval` holds the state of a card that asks a person before an agent goes on. It covers two cases: permission (approve, reject, request changes) and questions that are answered one at a time. You supply the markup; [ApprovalCard](https://ui.rivetjs.severyn.pro/components/approval-card/) in `@rivetjs/ui` is the finished version.

## Import and example

```tsx check
import { createApproval } from "@rivetjs/cdk/approval";
import { Button } from "@rivetjs/cdk/button";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function PublishApproval() {
  const root = ref<HTMLDivElement>();
  const flow = createApproval({
    onApprove: () => fetch("/api/publish", { method: "POST" }),
    onReject: () => {},
    announceStatus: (status) => (status === "approved" ? "Approved" : "Rejected"),
    announceError: () => "That did not work. Please try again.",
  });
  // Keeps focus in the card when the pressed button goes away.
  clientEffect(() => flow.follow(root()), { when: "interaction" });
  return (
    <div ref={root} role="group" aria-label="Publish version 4.2?" tabIndex={-1} data-approval="" aria-busy={flow.isSubmitting()}>
      <p>{flow.isSettled() ? `Result: ${flow.status()}` : "Publish version 4.2?"}</p>
      {flow.error() !== undefined && <p>That did not work. Please try again.</p>}
      <Button isDisabled={flow.isSettled()} onPress={() => flow.reject()}>Reject</Button>
      <Button isDisabled={flow.isSettled()} isPending={flow.isSubmitting()} onPress={() => flow.approve()}>Approve</Button>
    </div>
  );
}
```

## Status

| Status | Meaning |
| --- | --- |
| `pending` | Waits for the person. |
| `submitting` | The promise of an action is open. Answers cannot change. |
| `approved`, `rejected`, `changes-requested` | The person decided. |
| `answered` | Every question is answered and sent. |

An action handler may return a promise. If it rejects, the status goes back to `pending` and `error()` holds the reason, so the same button works again. `retry()` runs the failed action once more.

- `approve(detail)` takes any value that says which yes it was, such as `"always"`. `actionDetail()` returns it once the card is settled.
- `undo()` takes a settled card back to `pending` and keeps the answers. If `onUndo` rejects, the decision stands and `error()` holds the reason.

## Questions

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` | required | Key of the answer. |
| `title` | `string` | required | The question. |
| `description` | `string` | - | One line of help. |
| `options` | `ApprovalOption[]` | - | `{ value, label, description?, disabled? }`. |
| `multiple` | `boolean` | `false` | Several options may be picked. |
| `autoAdvance` | `boolean` | `true` | Go on after a single choice. |
| `allowCustom` | `boolean` | `false` | The person may write an answer. |
| `customPlaceholder` | `string` | - | Placeholder of that field. |

- An answer is `{ values: string[], custom?: string }`. With a single choice, an option and an own text replace each other.
- A single choice goes to the next question after 240 ms, long enough to see the mark. It never does on the last question, and not for a choice made with the keyboard, because arrow keys pick an option on every press.
- `next()` does nothing until the question is answered. On the last question it submits.
- `back()` keeps every answer.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `questions` | `ApprovalQuestion[]` or accessor | - | Leave out to ask for permission only. |
| `status`, `answers`, `step` | value, accessor or Signal | - | Controlled state. A Signal is written back. |
| `defaultStatus`, `defaultAnswers`, `defaultStep` | value | `"pending"`, `{}`, `0` | Start values. |
| `onStatusChange`, `onAnswersChange`, `onStepChange` | function | - | Called with the new value. |
| `onApprove` | `(detail?) => unknown` | - | May return a promise. Gets what `approve(detail)` was given. |
| `onReject`, `onRequestChanges` | `() => unknown` | - | May return a promise. |
| `onUndo` | `(status) => unknown` | - | Runs in `undo()`. May return a promise. |
| `onSubmit` | `(answers) => unknown` | - | May return a promise. |
| `autoAdvanceDelay` | `number` | `240` | Pause before the next question, in ms. |
| `announceStatus` | `(status) => string` | - | Text spoken once the card is settled. |
| `announceError` | `(error) => string` | - | Text spoken after a failed action. |

`approvalAnswerLabels(questions, answers)` lists the picked labels and own texts in order, ready for a result line.

## Markup and focus

`follow(root)` keeps focus inside the card. Run it in an effect: `clientEffect(() => flow.follow(root()), { when: "interaction" })`.

- `data-approval` with `tabIndex={-1}` on the root: takes focus when the card is settled and the pressed button goes away.
- `data-approval-question="<id>"` on each question, and inside it one element with `data-approval-focus` and `tabIndex={-1}`, usually the title: takes focus when the step changes.
- Focus moves only when it was inside the card before.
- You may render all questions and hide the others by CSS. Give those `inert`.

## Accessibility

- Use `role="group"` with a name, and real radio buttons and checkboxes for the options.
- Set `aria-busy` while `isSubmitting()` is true, and keep the pressed button focusable.
- The result is spoken once through the shared live region. Do not add a second live region for it.
