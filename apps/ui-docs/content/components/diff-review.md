---
title: DiffReview
description: "Changes of a file to check: keep or undo each one, with the lines around them, long unchanged parts folded."
template: reference
status: experimental
related: [components/terminal, components/approval-card, components/code-block]
---

Shows what somebody or a model wants to change in a file, and asks about each change. Give it two texts or a patch. The diff, the patch reader and the text that is left are functions of [`@rivetjs/cdk/diff-review`](https://cdk.rivetjs.severyn.pro/foundations/diff-review/). To ask one question about the whole, use [ApprovalCard](/components/approval-card/).

## Usage

```tsx
import { DiffReview } from "@rivetjs/ui/diff-review";
```

::example{id=diff-review-basic}

## Anatomy

```tsx
import { DiffReview } from "@rivetjs/ui/diff-review";

export default () => (
  <DiffReview after={'from: "15 March"'} before={'from: "1 March"'} file="rent.yml">
    <DiffReview.Header>
      <DiffReview.Mark />
      <DiffReview.File />
      <DiffReview.Count />
    </DiffReview.Header>
    <DiffReview.Content>{({ line }) => <DiffReview.Line line={line()} />}</DiffReview.Content>
  </DiffReview>
);
```

Without children all of them are there. Nothing is written anywhere: `resolveDiff(parts, decisions)` gives you the text to save.

## Examples

### Controlled

`decisions` is a value, an accessor or a two-way Signal: the answers by the `id` of the change.

::example{id=diff-review-controlled}

### From a patch

`readPatch` gives one entry for each file. With the old text as its second argument nothing is left out, and `resolveDiff` works.

::example{id=diff-review-patch}

### Long file

`context` is how many unchanged lines stay around a change.

::example{id=diff-review-long}

### Custom Line

::example{id=diff-review-custom-line}

### Custom Layout

::example{id=diff-review-custom-layout}

### Languages

::example{id=diff-review-languages}

## Customization

### Tailwind CSS

::example{id=diff-review-custom-styles}

### Global CSS

```css
@layer components {
  .diff-review {
    --diff-review-radius: 12px;
  }

  .diff-review__line {
    font-size: 14px;
  }
}
```

## Decisions

- Lines that lose leave, the others become ordinary lines in the same place. The numbers of a change do not move while others are answered.
- After an answer from the keyboard the focus goes to the same button of the next change, so Enter, Enter, Enter keeps them all.
- Ctrl+Z or ⌘Z takes the last answer given here back. Answers your app wrote into `decisions` are not in this list.
- `onDecisionsChange` gets all answers, `onDecide` the one that changed.
- Two texts that have almost nothing in common are one big change.
- See [the conversation](/components/terminal/#a-conversation-with-an-agent) with all six parts for an agent at work.

## Styling Reference

### CSS Classes

- `.diff-review` - The card.
- `.diff-review__header`, `.diff-review__mark`, `.diff-review__file`, `.diff-review__count` - The head.
- `.diff-review__content`, `.diff-review__line`, `.diff-review__gutter`, `.diff-review__code` - Lines with their signs.
- `.diff-review__actions`, `.diff-review__action` - The two buttons of a change.
- `.diff-review__fold` - Unchanged lines that are folded.

### CSS Variables

| Variable               | Default                            | Description                 |
| ---------------------- | ---------------------------------- | --------------------------- |
| `--diff-review-radius` | theme `--radius-3xl`, 32px at most | Corner of the card          |
| `--run-mark-size`      | `20px`                             | Size of the sign at the end |

### Data Attributes

- `[data-settled="true"]` - On the card: every change has its answer.
- `.diff-review__line[data-kind]` - How a line looks now: `same`, `added` or `removed`.
- `.diff-review__line[data-side]` - Where a changed line is from: `old` or `new`.

## API Reference

See the [full module API](/api/rivetjs/ui/diff-review/) for every named export.

### DiffReview

| Prop                | Type                                                                | Default                                  | Description                                                                                     |
| ------------------- | ------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `file`              | `string`                                                            | -                                        | Name of the file.                                                                               |
| `before`            | `string`                                                            | -                                        | The text as it was.                                                                             |
| `after`             | `string`                                                            | -                                        | The text with all changes.                                                                      |
| `parts`             | `readonly DiffPart[]`                                               | -                                        | Instead of the two texts: the parts of a patch, from `readPatch` of `@rivetjs/cdk/diff-review`. |
| `decisions`         | `DiffDecisions \| Signal<DiffDecisions> \| (() => DiffDecisions)`   | -                                        | The answers by the `id` of the change: a value, an accessor or a two-way Signal.                |
| `defaultDecisions`  | `DiffDecisions`                                                     | -                                        | Answers at the start                                                                            |
| `onDecisionsChange` | `(decisions: DiffDecisions) => void`                                | -                                        | All answers after a change                                                                      |
| `onDecide`          | `(change: DiffChange, decision: DiffDecision \| undefined) => void` | -                                        | One change got its answer, or it was taken back (`undefined`).                                  |
| `context`           | `number`                                                            | `3`                                      | Unchanged lines shown around a change; the others are folded.                                   |
| `labels`            | `Partial<DiffReviewLabels>`                                         | -                                        | The words, see Labels                                                                           |
| `children`          | `Content`                                                           | DiffReview.Header and DiffReview.Content | Your own arrangement of the parts                                                               |

### DiffReview.Content

| Prop       | Type                                      | Default | Description                                                                                   |
| ---------- | ----------------------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `children` | `(state: DiffReviewLineState) => Content` | -       | How one line is drawn: `(state) => <DiffReview.Line line={state.line()}>…</DiffReview.Line>`. |

The function child gets `line()` with `text`, `kind`, `before` and `after` (its numbers).

### Other parts

| Part     | Props                  | Description                                          |
| -------- | ---------------------- | ---------------------------------------------------- |
| `Header` | `div` attributes       | File and count                                       |
| `Mark`   | `children` (your icon) | A file, then a tick, or a line when nothing was kept |
| `File`   | `span` attributes      | `file`                                               |
| `Count`  | `span` attributes      | What is left, then how it ended                      |
| `Line`   | `line`, `children`     | One line; children replace its text                  |

### useDiffReview

Inside a `DiffReview`: `parts()`, `decisions()`, `left()`, `kept()`, `total()`, `decide(id, decision)`, `decideRest(decision)` and `takeBack()`.

### Labels

| Label                     | Default                 | Description                    |
| ------------------------- | ----------------------- | ------------------------------ |
| `left(count)`             | "2 to check"            | While changes wait             |
| `settled(kept, total)`    | "Both kept", "One kept" | When all have an answer        |
| `empty`                   | "No changes"            | Both texts are the same        |
| `keep`, `undo`            | "Keep", "Undo"          | The two buttons                |
| `unchanged(count, value)` | "12 unchanged lines"    | A fold                         |
| `added`, `removed`        | "Added", "Removed"      | Said before a changed line     |
| `change(line)`            | "Change in line 4"      | Name of the two buttons' group |

## Accessibility

- Up and Down go from change to change, Tab through both buttons.
- Each changed line says "Added" or "Removed" for screen readers; the colour is not the only sign.
- The buttons of a change are a group named by its line.
- The count is spoken when it changes.
- With reduced motion the lines change in place.

## Related Components

- [ApprovalCard](/components/approval-card/) - one question about the whole
- [CodeBlock](/components/code-block/) - shows a diff without asking
- [Terminal](/components/terminal/) - runs the tests afterwards
