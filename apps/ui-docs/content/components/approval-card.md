---
title: ApprovalCard
description: "Asks a person to approve, reject or answer questions before an agent goes on."
template: reference
status: experimental
related: [components/agent-plan, components/chat-tool, components/chat-conversation, components/radio-group, components/checkbox-group, showcase/voice]
---

Use an approval card when an agent must not go on alone: before a command, a payment, a change to data, or when it needs an answer. The card shows what is at stake, takes the decision and folds into one line with the result.

## Usage

```tsx
import { ApprovalCard } from "@rivetjs/ui/approval-card";
```

::example{id=approval-card-command}

## Anatomy

`ApprovalCard` is the finished card: the title row, your content, the questions, the error line and the buttons. A button is there only when its handler is.

For your own layout, start with `ApprovalCard.Root` and place the parts. The header stays when the card is settled and turns into the result; `Body` folds away.

```tsx
import { ApprovalCard } from "@rivetjs/ui/approval-card";

export default () => (
  <ApprovalCard.Root title="Run this on production?" onApprove={() => {}} onReject={() => {}}>
    <ApprovalCard.Header>
      <ApprovalCard.Icon />
      <ApprovalCard.Heading>
        <ApprovalCard.Title />
        <ApprovalCard.Description />
      </ApprovalCard.Heading>
      <ApprovalCard.UndoButton />
    </ApprovalCard.Header>
    <ApprovalCard.Body>
      <ApprovalCard.Content>
        <ApprovalCard.Command command="npm run db:migrate" />
      </ApprovalCard.Content>
      <ApprovalCard.Error />
      <ApprovalCard.Footer>
        <ApprovalCard.RejectButton />
        <ApprovalCard.ApproveButton />
      </ApprovalCard.Footer>
    </ApprovalCard.Body>
    <ApprovalCard.UndoError />
  </ApprovalCard.Root>
);
```

| Field of a question | Type               | Description                                                        |
| ------------------- | ------------------ | ------------------------------------------------------------------ |
| `id`                | `string`           | Key of the answer                                                  |
| `title`             | `string`           | The question                                                       |
| `description`       | `string`           | One line under it                                                  |
| `options`           | `ApprovalOption[]` | `{ value, label, description?, disabled? }`                        |
| `multiple`          | `boolean`          | Several options may be picked                                      |
| `autoAdvance`       | `boolean`          | Go on after a single choice. Default: `true`                       |
| `allowCustom`       | `boolean`          | Offer a field for an own answer, with `customPlaceholder` in it    |

## Examples

### Three answers

`actions` replaces the buttons. `detail` on a button says which yes it was: `onApprove`, `result` and `resultDescription` get it.

::example{id=approval-card-always-allow}

### Controlled

`status` takes a value, an accessor or a signal. With a signal the card writes the answer into it.

::example{id=approval-card-controlled}

### Questions

Use `questions` when the agent needs answers instead of a yes. One question is shown at a time, and `onSubmit` gets `{ [questionId]: { values, custom } }`.

::example{id=approval-card-questions}

### Danger

Use `tone="danger"` for steps that cannot be undone, and name the action on the button.

::example{id=approval-card-danger}

### Try again

Return a promise when the decision has to reach a server first. The pressed button is busy, the others are disabled, and a rejected promise shows `labels.error`.

::example{id=approval-card-error}

### Custom Option

`ApprovalCard.Questions`, `Options` and `Option` take a function for one question or one answer. `defaultChildren()` in an option is our label.

::example{id=approval-card-custom-question}

### Request changes

Use `onRequestChanges` when "no" usually means "not like this". Any content can explain the change; here it is a [Table](/components/table/).

::example{id=approval-card-database}

### In a chat

The card is a turn of a [ChatConversation](/components/chat-conversation/). A card that waits next to a plan is shown on [AgentPlan](/components/agent-plan/#wait-for-a-person).

::example{id=approval-card-chat}

## Customization

### Tailwind CSS

::example{id=approval-card-custom-styles}

### Global CSS

```css
@layer components {
  .approval-card {
    --approval-card-radius: 12px;
    --approval-card-padding: 6px;
  }
  .approval-card__risk {
    text-decoration: underline;
  }
}
```

## Decisions

- With `onUndo` the settled card has an Undo button. It asks again, with the answers it had. Return a promise if taking it back can fail.
- A single choice goes to the next question by itself, except on the last one and except for a choice made with the keyboard. Turn it off per question with `autoAdvance: false`, or change the pause with `autoAdvanceDelay`.
- Next stays disabled until the question is answered. Back keeps the answers.
- A long command wraps between its words. `risks` marks pieces to look at twice; the card does not look for them itself.
- `onDismiss` shows a close button, but the card stays: remove it in the handler.

## Styling Reference

### CSS Classes

- `.approval-card` - The card; declares the variables.
- `.approval-card__fold` - A part that opens and closes in place: body, question, error.
- `.approval-card__header`, `.approval-card__heading`, `.approval-card__title`, `.approval-card__description`, `.approval-card__undo` - The title row.
- `.approval-card__icon`, `.approval-card__picture`, `.approval-card__mark` - The tile, your icon in it and the mark that takes its place.
- `.approval-card__content` - What is being approved.
- `.approval-card__command`, `.approval-card__risk` - A command and its marked pieces.
- `.approval-card__questions`, `.approval-card__question-header`, `.approval-card__question-title`, `.approval-card__question-description`, `.approval-card__step` - The questions.
- `.approval-card__options`, `.approval-card__option`, `.approval-card__custom` - The answers.
- `.approval-card__error`, `.approval-card__error-icon`, `.approval-card__error-text` - Shown after a failed action.
- `.approval-card__footer`, `.approval-card__action`, `.approval-card__action--start`, `.approval-card__action--primary` - The buttons.
- `.approval-card__result` - The line of a settled card without a header.
- `.approval-card__dismiss` - The close button.

### CSS Variables

| Variable                  | Default               | Description                                                     |
| ------------------------- | --------------------- | --------------------------------------------------------------- |
| `--approval-card-radius`  | theme `--radius-3xl`  | Corner of the card. Options, icon and content get matching ones |
| `--approval-card-padding` | `calc(--spacing * 2)` | Space at the edge of the card and inside every row              |

### Data Attributes

- `[data-status]` - `pending`, `submitting`, `approved`, `rejected`, `changes-requested` or `answered`.
- `[data-tone="danger"]` - The danger tone.
- `[data-dismissible="true"]` - There is a close button.
- `.approval-card__fold[data-open="true"]` - The part is open.

## API Reference

See the [full module API](/api/rivetjs/ui/approval-card/) for every named export.

### ApprovalCard

Takes every prop of `ApprovalCard.Root` and these:

| Prop       | Type                              | Default       | Description                                                                  |
| ---------- | --------------------------------- | ------------- | ---------------------------------------------------------------------------- |
| `icon`     | `IconNode \| Function \| null`    | `ShieldAlert` | Lucide icon in the tile, a function that draws your own, or `null` for none  |
| `children` | `Content`                         | -             | What is being approved                                                       |
| `actions`  | `Content \| (() => Content)`      | from handlers | The buttons. Pass a function when they are parts of the card                 |

### ApprovalCard.Root

::api{symbol="@rivetjs/ui/approval-card#ApprovalCardRootProps"}

### Parts

| Part                                                                                          | Renders                                                                                                       |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Header`, `Heading`, `Title`, `Description`                                                   | The title row. `Title` takes `level` to be a heading                                                           |
| `Icon`                                                                                        | The tile. Takes `icon` or children                                                                            |
| `Body`                                                                                        | Everything that folds away when the card is settled                                                           |
| `Content`                                                                                     | What is being approved                                                                                        |
| `Command`                                                                                     | A command. Takes `command` and `risks`                                                                         |
| `Questions`, `Question`                                                                       | All questions, one of them open. `Questions` takes `(question, index) => Content`                             |
| `QuestionHeader`, `QuestionTitle`, `QuestionStep`, `QuestionDescription`                       | The head of one question                                                                                      |
| `Options`, `Option`, `CustomAnswer`                                                           | The answers. `Options` takes `(option) => Content`, `Option` takes content or a function                      |
| `Error`                                                                                       | The error line. Takes `icon`; a function child gets `error()` and `retry()`                                    |
| `UndoError`                                                                                   | The error line after an undo that failed. Place it outside of `Body`, which is folded then. Props of `Error`   |
| `Footer`                                                                                      | The buttons. Without children it picks them from the handlers                                                 |
| `ApproveButton`, `RejectButton`, `RequestChangesButton`, `BackButton`, `NextButton`, `UndoButton` | [Button](/components/button/) props. `ApproveButton` takes `detail`                                        |
| `DismissButton`                                                                               | The close button, only with `onDismiss`                                                                       |
| `Result`                                                                                      | One line for a layout without a header. Takes `icon`, `detail` and children                                   |

`useApprovalCard()` returns the state and the actions of the card inside it, the same object as `createApproval` of [`@rivetjs/cdk/approval`](https://cdk.rivetjs.severyn.pro/foundations/approval/). Outside it throws.

### Labels

| Label              | Default                                 |
| ------------------ | --------------------------------------- |
| `title`            | `"Approval required"`                   |
| `reject`           | `"Reject"`                              |
| `requestChanges`   | `"Request changes"`                     |
| `undo`             | `"Undo"`                                |
| `back`, `next`     | `"Back"`, `"Next"`                      |
| `dismiss`          | `"Dismiss"`                             |
| `custom`           | `"Something else"`                      |
| `step`             | `(step, total) => "1 of 3"`             |
| `error`            | `"That did not work. Please try again."` |
| `approved`         | `"Approved"`                            |
| `rejected`         | `"Rejected"`                            |
| `changesRequested` | `"Changes requested"`                   |
| `answered`         | `"Answered"`                            |

## Accessibility

- The card is a group named by its title or by the open question. Options are real radio buttons and checkboxes.
- While an action is sent, the content is `aria-busy` and the pressed button keeps focus.
- The result and errors are spoken once. Focus moves to the next question, or to the card once its buttons are gone.
- With a keyboard, arrow keys only pick; Next goes on. Enter in the own answer goes on too.
- With reduced motion the card changes without movement.

## Related Components

- [ChatTool](/components/chat-tool/): one tool call that asks before it runs.
- [AgentPlan](/components/agent-plan/): the plan that waits for this answer.
- [AlertDialog](/components/alert-dialog/): a question of the app that stops everything else.
- [HoldButton](/components/hold-button/): a yes that takes a moment to say.
- [RadioGroup](/components/radio-group/): a choice in a form.
