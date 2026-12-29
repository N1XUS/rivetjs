# libs/cdk/terminal

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/terminal`: output of a command. Behaviour only; ui = `@rivetjs/ui/terminal`. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Files

| File               | What                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| `types.ts`         | lines, spans, tones, limits, `rest`                                                                  |
| `output.ts`        | server + browser: `writeOutput`, `readOutput`, `lastLines`, `EMPTY_OUTPUT`. Start here               |
| `style.ts`         | numbers of a colour code (`ESC [ … m`) → tone and bold                                               |
| `stream.ts`        | `streamOutput`: a `fetch` body, a stream or an iterable → a signal                                   |
| `attach.ts`        | browser: `attachTerminal(view, lines)` → `{ destroy }`, the lines slide up, a reader keeps the place |
| `leaving-lines.ts` | the lines of the run before leave as a copy                                                          |

## Markup

```
view                positioned, scrolls, flex-direction: column-reverse, overflow-anchor: none
  sheet             margin-block-end: auto (few lines stand at the top)
    lines           positioned; gets transform while it slides
      one element per line
  [inert]           copy of the lines that leave, gone after 140 ms
```

## Invariants

- The value is plain data (resume format): `lines`, `hidden`, `rest` = what the next chunk goes on from (open line, open colour code, style). `writeOutput` leaves the old value alone.
- Chunks end anywhere: in a line, in a colour code, in a UTF-8 character. Same result as the whole text at once.
- Read: colours, bold, `\r` writes over the line. Text stays text: no HTML, codes that are not colours are dropped (cursor, titles, links).
- Bound: `maxLines` + `maxLineLength`; `hidden` counts on. A chunk costs its own length + the kept lines, never the whole output.
- `streamOutput` writes the signal once per picture at most. Bytes that end inside a letter leave U+FFFD.
- End in view = CSS, no script. The script only slides (`transform` on `lines`) and keeps the place of who has scrolled up (`overflow-anchor: none`: not both).
- One `MutationObserver`, no work per line at rest. More than 12 lines at once, reduced motion, out of view: no motion.
- The next line goes on from place and speed of the slide. Another run, a folded window, another width: the slide ends at once.
- The lines of the first run are copied when the script attaches: on a page from the server they are emptied before they leave, so the leaving copy of that one change comes from there.
- `view` and `lines` are both positioned: places are `lines.offsetTop + line.offsetTop`.

## Tests

- `../tests/terminal.test.ts`, `../tests/terminal.browser.test.tsx`, `../tests/terminal-interrupted.browser.test.tsx` (scrolled, folded, another run, let go in the middle); ui parts `libs/ui/tests/{work,work.server,terminal-parts}.test.tsx`.
