---
title: ApprovalCard
description: "Asks a person to approve, reject or answer questions before an agent goes on."
template: reference
status: experimental
related: [components/agent-plan, components/chat-tool, components/chat-conversation, components/radio-group, components/checkbox-group, showcase/voice]
---

Use an approval card when an agent must not go on alone: before a command, a payment, a change to data, or when it needs an answer. The card shows what is at stake, takes the decision and folds into one line with the result.

## Usage

::example{id=approval-card-command}

## Anatomy

`ApprovalCard` is the finished card. A button exists only when its handler does.

```tsx
import { ApprovalCard } from "@rivetjs/ui/approval-card";

export default () => (
  <ApprovalCard title="Run this command?" onApprove={() => {}} onReject={() => {}}>
    npm run db:migrate
  </ApprovalCard>
);
```

For your own layout, start with `ApprovalCard.Root` and place the parts. The root takes the same state and handlers.

```tsx
import { ApprovalCard } from "@rivetjs/ui/approval-card";

export default () => (
  <ApprovalCard.Root onApprove={() => {}} onReject={() => {}}>
    <ApprovalCard.Body>
      <ApprovalCard.Header>
        <ApprovalCard.Icon />
        <ApprovalCard.Title>Run this command?</ApprovalCard.Title>
      </ApprovalCard.Header>
      <ApprovalCard.Content>npm run db:migrate</ApprovalCard.Content>
      <ApprovalCard.Error />
      <ApprovalCard.Footer>
        <ApprovalCard.RejectButton />
        <ApprovalCard.ApproveButton>Run</ApprovalCard.ApproveButton>
      </ApprovalCard.Footer>
    </ApprovalCard.Body>
    <ApprovalCard.Result />
  </ApprovalCard.Root>
);
```

## Examples

### Questions

Use `questions` when the agent needs answers instead of a yes. One question is shown at a time.

::example{id=approval-card-questions}

- A single choice goes to the next question by itself, except on the last one and except for a choice made with the keyboard. Turn it off per question with `autoAdvance: false`.
- Next stays disabled until the question is answered. Back keeps the answers.
- `onSubmit` gets `{ [questionId]: { values, custom } }`.

### Request changes

Use `onRequestChanges` when "no" usually means "not like this". Any content can explain the change; here it is a [Table](/components/table/).

::example{id=approval-card-database}

### Danger

Use `tone="danger"` for steps that cannot be undone, and name the action on the button.

::example{id=approval-card-danger}

### Try again

Return a promise when the decision has to reach a server first. The pressed button is busy, the others are disabled, and a rejected promise shows `labels.error`.

::example{id=approval-card-error}

## With other components

### In a chat

Use the card as a turn of a [ChatConversation](/components/chat-conversation/). Hold `status` yourself when the rest of the chat depends on it.

::example{id=approval-card-chat}

### Next to a plan

Use it with an [AgentPlan](/components/agent-plan/) that waits for the answer.

::example{id=agent-plan-approval}

## Styling Reference

### CSS Classes

- `.approval-card` - The card; declares the variables.
- `.approval-card__fold` - A part that opens and closes in place: body, question, error, result.
- `.approval-card__header`, `.approval-card__icon`, `.approval-card__heading`, `.approval-card__title`, `.approval-card__description` - The title row.
- `.approval-card__content` - What is being approved.
- `.approval-card__questions`, `.approval-card__question-header`, `.approval-card__question-title`, `.approval-card__question-description`, `.approval-card__step` - The questions.
- `.approval-card__options`, `.approval-card__option`, `.approval-card__custom` - The answers.
- `.approval-card__error` - Shown after a failed action.
- `.approval-card__footer`, `.approval-card__action`, `.approval-card__action--start`, `.approval-card__action--primary` - The buttons.
- `.approval-card__result`, `.approval-card__result-icon`, `.approval-card__result-text` - The line of a settled card.
- `.approval-card__dismiss` - The close button.

### Data Attributes

- `[data-status]` - `pending`, `submitting`, `approved`, `rejected`, `changes-requested` or `answered`.
- `[data-tone="danger"]` - The danger tone.
- `[data-dismissible="true"]` - There is a close button.
- `.approval-card__fold[data-open="true"]` - The part is open.

### CSS Variables

| Variable                  | Default               | Description                                                     |
| ------------------------- | --------------------- | --------------------------------------------------------------- |
| `--approval-card-radius`  | theme `--radius-3xl`  | Corner of the card. Options, icon and content get matching ones |
| `--approval-card-padding` | `calc(--spacing * 2)` | Space at the edge of the card and inside every row              |

## API Reference

See the [full module API](/api/rivetjs/ui/approval-card/) for every named export.

### ApprovalCard

Takes every prop of `ApprovalCard.Root` and these:

| Prop          | Type                             | Default               | Description                                          |
| ------------- | -------------------------------- | --------------------- | ---------------------------------------------------- |
| `title`       | `Content`                        | `"Approval required"` | What the agent asks for. No default with `questions` |
| `description` | `Content`                        | -                     | One line under the title                             |
| `icon`        | `IconNode \| null`               | `ShieldAlert`         | Lucide icon in the tile; `null` removes the tile     |
| `children`    | `Content`                        | -                     | What is being approved                               |
| `result`      | `Content \| (status) => Content` | status and title      | Text of the settled card                             |

### ApprovalCard.Root

::api{symbol="@rivetjs/ui/approval-card#ApprovalCardRootProps"}

### Parts

| Part                                                                                | Renders                                                                                             |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `Body`                                                                              | Everything that folds away when the card is settled                                                 |
| `Header`, `Icon`, `Title`, `Description`                                            | The title row. `Icon` takes `icon`                                                                  |
| `Content`                                                                           | What is being approved                                                                              |
| `Questions`                                                                         | All questions, one of them open                                                                     |
| `Error`                                                                             | The error line. Children replace `labels.error`                                                     |
| `Footer`                                                                            | The buttons. Without children it picks them from the handlers                                       |
| `ApproveButton`, `RejectButton`, `RequestChangesButton`, `BackButton`, `NextButton` | [Button](/components/button/) props without `onPress` and `isPending`                               |
| `DismissButton`                                                                     | The close button, only with `onDismiss`                                                             |
| `Result`                                                                            | The line of a settled card. `detail` follows the status word; children, or a function, replace both |

### Labels

`labels` takes any of `reject`, `requestChanges`, `back`, `next`, `dismiss`, `custom`, `step(step, total)`, `error` (text or function), `approved`, `rejected`, `changesRequested` and `answered`.

## Accessibility

- The card is a group named by its title or by the open question. Options are real radio buttons and checkboxes.
- While an action is sent, the content is `aria-busy` and the pressed button keeps focus.
- The result and errors are spoken once. Focus moves to the next question, or to the card once its buttons are gone.
- With a keyboard, arrow keys only pick; Next goes on. Enter in the own answer goes on too.
- With reduced motion the card changes without movement.

## Related Components

- [AgentPlan](/components/agent-plan/)
- [ChatTool](/components/chat-tool/)
- [ChatConversation](/components/chat-conversation/)
- [RadioGroup](/components/radio-group/)
