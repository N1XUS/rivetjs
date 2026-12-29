# Parts for an agent at work: Terminal, DiffReview, Subagents, RunNotice, Checkpoint, AnswerVersions

Approved mock: `.artifacts/ui-components/ai2/` (scenes te, df, ag, no, ck, ve; `TABLE.md`). Lane `work`, 2026-12-26.

## Do we already have this?

| Piece | Used | Why not something else |
| --- | --- | --- |
| Terminal | ui `Disclosure` (head, fold), `TextSwap` motion through `utils/status-line`, `springValue` | `ChatTool` = one call with JSON in and out, state read once; `CodeBlock` = finished text, starts at its first line, no bound, no colours of a terminal. New: bounded output (`writeOutput`), ANSI → theme colours, window that starts and stays at its end |
| DiffReview | ui `Button`, `cdk/list-motion` (rows, card edge, what follows), `status-line` | `CodeBlock language="diff"` only colours text. New: line diff, patch reader, decisions, resolved text |
| Subagents | ui `Disclosure`, `status-line`, rolled digits (`utils/rolled-text`), `Button` | `AgentPlan` = steps in an order, progress bar, "Needs you"; `ChainOfThought` = steps of one. Both files are changed by lane `refresh` now. Statuses are the same five words, so one row part can serve both later |
| RunNotice | ui `Button`, `status-line` | `Alert` = a card with title and text; this is one line that comes out of a text and folds back, and says its reason itself |
| Checkpoint | ui `Button`, `status-line` | `Separator` with a label has no state and nothing after it |
| AnswerVersions | ui `Button`, `rolled-text`, `glide`, `ChatMessageActions` around it | `Pagination` = links to pages; `Carousel` = slides side by side in a scroller. New: text goes one way, the next comes from the other side, height follows |
| Mark of all of them | `utils/run-mark` (new, internal): lucide `CircleCheck` / `CircleAlert` / `CircleMinus`, drawn by CSS | `Spinner` has no end; `AgentPlan` cross-fades five icons; `cdk/morph-button` loader = script, one per button. No script here |

## Who owns what

State comes from outside in every part, each action is a callback. Nothing starts, stops or retries by itself.

| Part | State | Actions | cdk |
| --- | --- | --- | --- |
| Terminal | `status`, `output` (text, lines or the value of `streamOutput`), `duration`, `isExpanded` | `onExpandedChange` | `terminal`: `writeOutput`, `readOutput`, `streamOutput`, `lastLines`, `EMPTY_OUTPUT`, `attachTerminal` |
| DiffReview | `before` + `after` or `parts`, `decisions` | `onDecide`, `onDecisionsChange` | `diff-review`: `diffLines`, `readPatch`, `changesOf`, `decideAll`, `resolveDiff`, `diffRows`, `reviewKey` |
| Subagents | `agents`, `isExpanded` | `onRetry`, `onExpandedChange` | none, state only |
| RunNotice | `reason` (`stopped`, `offline`, `limit`, `failed`, `restored`), `until` | `onAction` | none |
| Checkpoint | `isBack`, `count`, `time` | `onBackChange` | none |
| AnswerVersions | `index`, `count` | `onIndexChange`, `onAgain` | `answer-versions`: `attachAnswerVersions` |

## Changes (gaps of the mock's table filled)

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted |
| --- | --- | --- | --- | --- | --- |
| Terminal: new line | command, time | top line under a soft edge | line from below, window follows | spring 24 | goes on from its speed |
| Terminal: person scrolled up | what they read | nothing | nothing moves | 0 | back at the end = follows again |
| Terminal: over `maxLines` | last lines | first lines | "1,240 earlier lines hidden" on top | at once, out of view | - |
| Terminal: passed | command | output folds into the head | tick closes the ring, words swap | ring, 900 ms later the fold | press opens; a press before = no fold by itself |
| Terminal: failed / stopped | command, last lines | nothing | red mark, the failed line is red | ring first | same |
| Terminal: run again | head | old lines | first line; the window opens | at once | - |
| DiffReview: keep / undo | file, plain lines | the lines that lose, the two buttons | ground of the others fades to plain, count | fold 280 | rows turn |
| DiffReview: taken back (Ctrl/Cmd+Z, or from outside) | same | nothing | lines and buttons unfold where they were | 280 | rows turn |
| DiffReview: all answered | file name | file icon | tick (or a line when nothing was kept), "Both kept" | after the fold | same |
| DiffReview: unchanged lines opened | lines around | the button | the lines, out of its place | 280 | rows turn |
| Subagents: next step | name | old words up | new words | each at its own time | replaced |
| Subagents: all done | head | rows into the head | tick, "Helpers finished" | last tick, 1.5 s, fold | press opens |
| Subagents: one failed or waits | rows, open | nothing | mark, own words, "Try again" | ring first | - |
| RunNotice: answer breaks | text so far | nothing | line from under the text | 180 | fold turns |
| RunNotice: other reason | mark's place, button's place | old words up | new words, other mark | words 0, mark 60 | words replaced |
| RunNotice: goes on | text so far | line folds up, keeps its words | text from the same letter (the app's) | fold, then text | same |
| Checkpoint: go back | messages before | later messages fold under the line | other words, other button | together | fold turns |
| AnswerVersions: other one | buttons | text away, 24 px, against the direction | text from the other side, height springs, digit rolls | 0 / 85 | place and speed kept |
| AnswerVersions: write again | buttons, count | text away | what the app shows while it waits, then its text | icon turns once | next press wins |

At rest nothing runs, but the ring of what works. First picture: complete, no entrance. A page that is only read loads nothing.

## Uses

1 plain; 2 own layout from the parts; 3 one region redrawn; 4 one row drawn differently (`Subagents.Item`, `DiffReview.Line` with colours of the highlighter); 5 words of another language; 7 state outside (`isExpanded`, `decisions`, `index`: value, accessor or signal); 8 buttons of the app ("Keep all"); 9 classes and variables. 6: no part here is a link; the buttons are ui `Button`s and take its props.

## Who writes the DOM

| Element | Text by | Attributes and style by | App's content | Missing |
| --- | --- | --- | --- | --- |
| words of a head, a row, a notice | `status-line` in our default piece | component | stays, nothing is written into it | skipped |
| lines of the terminal | component (`For`) | cdk: `transform` of the list while it follows | - | - |
| rows of the diff | component (`For`) | `cdk/list-motion` for the way | stays | - |
| answer | app | cdk: `transform` / `opacity` on its box, a copy without ids that leaves | stays | no motion |
