# libs/ui/src/components/rule-sentence

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/rule-sentence`: an automation one can read. Its colored words are pickers, the sentence can be tried out. Motion and keys = `@rivetjs/cdk/rule-sentence`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                         | What                                                        |
| ---------------------------- | ----------------------------------------------------------- |
| `root.tsx`, `root-props.ts`  | `RuleSentence`: puts everything together. Start here        |
| `values.ts`                  | what stands in each slot, held by the app or by us          |
| `behavior.ts`                | the cdk on the rule; every change goes through its `update` |
| `try-out.ts`                 | runs a try-out and says what came out                       |
| `context.ts`, `labels.ts`    | what the root shares, `useRuleSentence`; our English words  |
| `header.tsx`, `sentence.tsx` | Header; Sentence with the buttons of its slots              |
| `options.tsx`                | Options, Option, the place of a control of the app          |
| `runs.tsx`, `footer.tsx`     | Runs; Footer                                                |

## Markup

```
RuleSentence       div[data-rule-sentence]     data-open while a slot is open
  Header
  div              [data-rule-stage]
    Sentence       [data-rule-text] > [data-rule-word], button[data-rule-slot] > plate, value
    div            [data-rule-place]
      Options      [data-rule-options]  role=listbox, or a control of the app
        Option     [data-rule-option] > [data-rule-option-text]
      rest         [data-rule-rest]     Runs, or content of the app
    div            [data-rule-layer]    empty: what leaves is drawn here
  Footer
```

## Invariants

- Sentence = data in the word order of its language: words, and slots anywhere between them.
- Elements change only inside `update` of the cdk, else nothing can move to its new place.
- Names, roles and keys come from the data, not from what is drawn.
- Nothing here runs a rule: what a try-out finds is the answer of the app, step by step.

## Tests

- `libs/ui/tests/devices-set*.test.tsx`; cdk `libs/cdk/tests/rule-sentence*.test.ts*`, `libs/cdk/tests/home-parts.browser.test.tsx`; ui-docs examples `rule-sentence-*`.
