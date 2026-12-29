---
title: Terminal
description: "Output of a command, line by line: it follows the last line, folds when the command passed and stays open when it failed."
template: reference
status: experimental
related: [components/subagents, components/diff-review, components/chat-tool, components/code-block]
---

Shows a command an agent or a server runs: what it prints now, how long it takes and how it ended. The buffer, the colour codes and the window without a look are in [`@rivetjs/cdk/terminal`](https://cdk.rivetjs.severyn.pro/foundations/terminal/). For a call with input and result use [ChatTool](/components/chat-tool/), for code that is finished [CodeBlock](/components/code-block/).

## Usage

```tsx
import { Terminal } from "@rivetjs/ui/terminal";
```

::example{id=terminal-basic}

## Anatomy

```tsx
import { Terminal } from "@rivetjs/ui/terminal";

export default () => (
  <Terminal command="npm test" duration={2800} output="24 files, 118 tests" status="passed" title="Tests passed">
    <Terminal.Header>
      <Terminal.Mark />
      <Terminal.Title />
      <Terminal.Command />
      <Terminal.Duration />
    </Terminal.Header>
    <Terminal.Output>{({ line }) => <Terminal.Line line={line()} />}</Terminal.Output>
  </Terminal>
);
```

Without children all of them are there. `output` takes a text as the command wrote it, an array of lines, or the value `streamOutput` and `writeOutput` keep.

| Field of a line | Type                                             | Description                                           |
| --------------- | ------------------------------------------------ | ----------------------------------------------------- |
| `text`          | `string`                                         | What it says. Always text, never HTML                 |
| `tone`          | `"accent" \| "success" \| "warning" \| "danger"` | Colour of the whole line, such as the one that failed |
| `spans`         | `{ text, tone?, isStrong? }[]`                   | Parts of the text that look different                 |

## Examples

### States

::example{id=terminal-states}

### From a stream

`streamOutput` of `@rivetjs/cdk/terminal` reads the body of a `fetch`, a `ReadableStream` or an async iterable into a signal, once per picture at most.

::example{id=terminal-stream}

### Long output

`maxLines` is what stays in the page, `visibleLines` what is seen at once.

::example{id=terminal-long}

### Controlled

::example{id=terminal-controlled}

### Custom Line

::example{id=terminal-custom-line}

### Custom Layout

::example{id=terminal-custom-layout}

### Languages

::example{id=terminal-languages}

### A conversation with an agent

Helpers, an answer that can be stopped, a point to go back to, changes to check and the tests that run after them. `agent.ts` stands in for a server; the page knows nothing else about it.

::example{id=terminal-conversation}

## Customization

### Tailwind CSS

::example{id=terminal-custom-styles}

### Global CSS

```css
@layer components {
  .terminal {
    --terminal-radius: 12px;
    --terminal-inset: 8px;
  }

  .terminal__line[data-tone="danger"] {
    font-weight: 600;
  }
}
```

## Decisions

- It opens when `status` becomes `"running"`, and folds 0.9 s after `"passed"`. It stays open when somebody has pressed the head in the meantime, or has the focus or selected text in the output.
- `"failed"` and `"stopped"` never fold it.
- Somebody who scrolls up to read stays where they are while lines come in. Back at the end it follows again.
- A line that ends in a carriage return is written over by the next one, as in a terminal. Codes that move the cursor elsewhere are left out.
- More than 12 lines at once are there without motion.
- `duration` is a number of the app: the card has no clock of its own.

## Styling Reference

### CSS Classes

- `.terminal` - The card.
- `.terminal__header`, `.terminal__title`, `.terminal__command`, `.terminal__duration`, `.terminal__indicator` - The head.
- `.terminal__output` - The window that scrolls.
- `.terminal__hidden` - How many lines are not kept.
- `.terminal__line`, `.terminal__span` - One line and a part of it.
- `.run-mark` - The ring and its sign.

### CSS Variables

| Variable            | Default                            | Description                                        |
| ------------------- | ---------------------------------- | -------------------------------------------------- |
| `--terminal-radius` | theme `--radius-3xl`, 32px at most | Corner of the card. The window gets a matching one |
| `--terminal-inset`  | `12px`                             | Space between the card and the window              |
| `--run-mark-size`   | `20px`                             | Size of the ring                                   |

### Data Attributes

- `[data-status]` - On the card: `running`, `passed`, `failed` or `stopped`.
- `[data-tone]` - On a line or a part of it.
- `.terminal__output[data-over="true"]` - There are more lines than are seen.

## API Reference

See the [full module API](/api/rivetjs/ui/terminal/) for every named export.

### Terminal

| Prop              | Type                                            | Default                             | Description                                                                                                                                                                                   |
| ----------------- | ----------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `string`                                        | -                                   | Id of the card                                                                                                                                                                                |
| `status`          | `TerminalStatus`                                | `"running"`                         | How the command stands.                                                                                                                                                                       |
| `title`           | `string`                                        | the label of the status             | What it is about, in plain words: "Tests passed".                                                                                                                                             |
| `command`         | `string`                                        | -                                   | The command itself, below the title.                                                                                                                                                          |
| `output`          | `TerminalOutputValue`                           | -                                   | What it printed: a text as the command wrote it (colour codes become colours of the theme), lines of your own, or the value `streamOutput` and `writeOutput` of `@rivetjs/cdk/terminal` keep. |
| `duration`        | `number`                                        | -                                   | Milliseconds it has taken so far.                                                                                                                                                             |
| `maxLines`        | `number`                                        | `500`                               | How many of the last lines are kept in the page.                                                                                                                                              |
| `visibleLines`    | `number`                                        | `5`                                 | Lines seen at once; the others are reached by scrolling.                                                                                                                                      |
| `isExpanded`      | `boolean \| Signal<boolean> \| (() => boolean)` | -                                   | Open or folded: a value, an accessor or a two-way Signal.                                                                                                                                     |
| `defaultExpanded` | `boolean`                                       | open, unless it has passed already  | Open at the start.                                                                                                                                                                            |
| `isAutoFolding`   | `boolean`                                       | `true`                              | Opens when a run begins and folds a moment after it passed.                                                                                                                                   |
| `labels`          | `Partial<TerminalLabels>`                       | -                                   | The words, see Labels                                                                                                                                                                         |
| `children`        | `Content`                                       | Terminal.Header and Terminal.Output | Your own arrangement of the parts                                                                                                                                                             |

### Terminal.Output

| Prop       | Type                                    | Default | Description                                                                |
| ---------- | --------------------------------------- | ------- | -------------------------------------------------------------------------- |
| `children` | `(state: TerminalLineState) => Content` | -       | How one line is drawn: `(state) => <Terminal.Line line={state.line()} />`. |

The function child gets `line()` and `number()`, counted from the very first line.

### Other parts

| Part       | Props                     | Description                         |
| ---------- | ------------------------- | ----------------------------------- |
| `Header`   | `children`, `level` (`3`) | Button that folds the output        |
| `Mark`     | `class`                   | The ring and its sign               |
| `Title`    | `span` attributes         | `title`, or the label of the status |
| `Command`  | `span` attributes         | The command, always left to right   |
| `Duration` | `span` attributes         | `duration` in words                 |
| `Line`     | `line`, `children`        | One line                            |

### useTerminal

Inside a `Terminal`: `status()`, `title()`, `command()`, `output()`, `duration()` and `isExpanded()`.

### Labels

| Label                                    | Default                                    | Description                       |
| ---------------------------------------- | ------------------------------------------ | --------------------------------- |
| `running`, `passed`, `failed`, `stopped` | "Running", "Finished", "Failed", "Stopped" | Title without `title`             |
| `output`                                 | "Output"                                   | Name of the window                |
| `hidden(count, value)`                   | "1,240 earlier lines hidden"               | `count` is written for the locale |
| `duration(milliseconds, locale)`         | "2.8 s", "1 min 12 s"                      | How long it took                  |

## Accessibility

- The head is a heading with a button that has `aria-expanded`.
- The window is a named region that takes the focus, so arrow keys scroll it.
- How it ended is spoken once. Lines are not: there are too many.
- With reduced motion lines are just there, and the ring turns slowly.

## Related Components

- [ChatTool](/components/chat-tool/) - one call with its input and result
- [CodeBlock](/components/code-block/) - code that is finished
- [DiffReview](/components/diff-review/) - what the agent wants to change before it runs
- [Subagents](/components/subagents/) - several at work at once
