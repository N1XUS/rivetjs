---
title: Terminal
description: "Output of a command as lines: colour codes, a bound, a stream, and a window that follows its end."
template: guide
status: experimental
related: [foundations/chat, foundations/diff-review]
---

A buffer for what a command prints, and the motion of the window around it. For a styled one, use [`Terminal`](https://ui.rivetjs.severyn.pro/components/terminal/) from `@rivetjs/ui`.

## Read a stream

```tsx check
import { EMPTY_OUTPUT, streamOutput, type TerminalOutput } from "@rivetjs/cdk/terminal";
import { signal } from "@rivetjs/reactivity";

const output = signal<TerminalOutput>(EMPTY_OUTPUT);
const stop = new AbortController();

export async function run() {
  const answer = await fetch("/api/run", { method: "POST", signal: stop.signal });
  await streamOutput(output, answer.body!, { maxLines: 2000, signal: stop.signal });
}
```

`output().lines` are the last lines, `output().hidden` is how many were dropped before them. The value is plain data: it can be sent from a server and go on in the browser.

## Functions

| Function                                 | Behavior                                                                                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `writeOutput(output, chunk, limits?)`    | A new value with the chunk at its end. A chunk may end inside a line or a colour code.                                                                   |
| `readOutput(text, limits?)`              | The whole text at once.                                                                                                                                  |
| `streamOutput(target, source, options?)` | Writes everything `source` sends into the signal, once per picture at most. `source`: a `ReadableStream` or an async iterable of strings or UTF-8 bytes. |
| `lastLines(lines, hidden?, maxLines?)`   | The end of lines you have already.                                                                                                                       |

| Limit           | Default | Behavior                     |
| --------------- | ------- | ---------------------------- |
| `maxLines`      | `1000`  | Lines that are kept.         |
| `maxLineLength` | `2000`  | Characters kept of one line. |

A line has `text`, a `tone` (`"accent"`, `"success"`, `"warning"`, `"danger"`) and `spans` when its parts look different. Red is `danger`, green `success`, yellow `warning`, blue, magenta and cyan `accent`; other colours and codes that move the cursor are left out. A carriage return writes over the line.

## Follow the end

```html
<div class="window" tabindex="0">
  <div class="sheet"><div class="lines"></div></div>
</div>
```

```css
.window {
  position: relative;
  display: flex;
  flex-direction: column-reverse;
  overflow: auto;
  overflow-anchor: none;
  height: 100px;
}
.sheet {
  margin-block-end: auto;
}
.lines {
  position: relative;
}
```

A column that begins at its bottom keeps its end in view without a script. `attachTerminal(window, lines)` adds the motion: lines slide up when others come, and who has scrolled up to read stays where they are. `lines` holds one element per line. It returns `{ destroy }`.

## Accessibility

- Give the window a name, `role="region"` and `tabindex="0"`, so that arrow keys scroll it.
- With reduced motion lines are just there.
