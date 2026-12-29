# libs/ui/src/components/approval-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/approval-card`: asks a person before an agent goes on: permission (approve, reject, request changes) or questions, one at a time. Steps, answers, promises, focus and speech = `@rivetjs/cdk/approval`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                    | What                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `preset.tsx`            | `ApprovalCard`: which parts stand in the card, for permission and for questions. Start here |
| `root.tsx`              | `ApprovalCard.Root`: props, the flow, what names the card                                   |
| `words.ts`              | the sentences that change with the answer: title, second line, result, error                |
| `header.tsx`            | Header, Heading, Icon, Title, Description                                                   |
| `body.tsx`              | Body, Content, Command, Error                                                               |
| `questions.tsx`         | Questions, Question and its title, step, description                                        |
| `options.tsx`           | Options, Option, CustomAnswer                                                               |
| `buttons.tsx`           | Footer, all buttons, which of them is at work                                               |
| `result.tsx`            | Result: the line that is left of a card without a header                                    |
| `status-mark.ts`        | status → tick, bar or nothing                                                               |
| `context.ts`            | what the root shares; `useApprovalCard`, the question around                                |
| `types.ts`, `labels.ts` | shared prop types; words                                                                    |

## Markup

```
[approval-card] role=group     data-approval, data-status, data-tone, data-dismissible, tabindex=-1
  Header                       stays when the card is answered
    Icon                       picture + RunMark, which takes its place with the answer
    Heading > Title, Description   StatusLine: the words change with motion
    UndoButton                 span.__undo[data-open] > Button, only with `onUndo`
  Body                         fold; data-open until the answer, aria-busy
    Content > Command          code; odd pieces are the risks
    Questions > Question       fold[data-approval-question]; data-open = its turn
      QuestionHeader           QuestionTitle[data-approval-focus], QuestionStep
      QuestionDescription, Options (RadioGroup or CheckboxGroup), CustomAnswer
    Error                      fold
    Footer                     buttons, each with a pending mark
  Result                       fold; only in a card without a header
  DismissButton                only with `onDismiss`
```

Fold = `grid-template-rows` 0fr ↔ 1fr and opacity, `inert` while closed.

## Invariants

- Nothing is mounted or removed when the card changes: every question, the body and the result line are drawn from the start. So height and content blend, a change midway turns around, and the server markup is complete.
- What folds away keeps its last words (`last` in Error and Result), so nothing empties on the way.
- A button exists only for an action with a handler (`has`). A status that the app holds at `"submitting"` names no action: the main button shows it.
- App first: `onPress` of a button runs before its action.

## Gotchas

- `ApprovalCardErrorState` and the props of DismissButton are not exported: not part of the public API.
- The options are drawn by `OptionRows`, a component of its own: a function that returns JSX is no boundary on a resumed page.

## Tests

- `libs/ui/tests/approval-card.test.tsx`, `approval-card.server.test.tsx`; ties of the stylesheets `libs/ui/tests/styles-split.test.ts`; production pages: ui-docs examples `approval-card-*`.
