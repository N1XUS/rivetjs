# libs/cdk/rule-sentence

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/rule-sentence`: `attachRuleSentence(root, { onChoose, onClose })` → `{ update, choose, key, tryOut, halt, destroy }`, `focusRuleOptions`; `words.ts` = pure (`rulePieces`, `ruleText`). Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/rule-sentence`.

## Files

| File                             | What                                                                 |
| -------------------------------- | -------------------------------------------------------------------- |
| `types.ts`                       | steps, options, controller                                           |
| `attach.ts`                      | joins the pieces below. Start here                                   |
| `update.ts`                      | `update(change)`: seen before → change → seen now → play             |
| `snapshot.ts`                    | where every word and option is seen                                  |
| `word-moves.ts`, `list-moves.ts` | words slide, leave, arrive; options come out of the slot and go back |
| `landing.ts`                     | the chosen option flies into the sentence                            |
| `ghost.ts`                       | a copy of what leaves, drawn in the layer                            |
| `flights.ts`                     | the springs, and playing one of them                                 |
| `list-keys.ts`                   | keys of the open list, typeahead                                     |
| `focus.ts`                       | `focusRuleOptions`: focus into what has opened                       |
| `try-out.ts`                     | lights the slots one after another                                   |
| `parts.ts`                       | finds the parts by attribute                                         |
| `words.ts`                       | pure: `rulePieces`, `ruleText`                                       |

## Markup

```
[data-rule-sentence]           data-open while a slot is open
  [data-rule-stage]            positioned; its height follows what is in it
    [data-rule-text]
      [data-rule-word=<key>]   a word that moves as one piece
      button[data-rule-word=<key>][data-rule-slot=<id>]   data-empty without a value; gets data-lit, data-stopped
        [data-rule-plate]      its surface
        [data-rule-value]      its words
    [data-rule-place]
      [data-rule-rest]         what stands there while nothing is open
      [data-rule-options=<slot>]   role=listbox, or a control of the app
        [data-rule-option]     role=option. data-text = what typing finds, else its text. aria-disabled=true: not taken
          [data-rule-option-text]   the words that fly into the sentence, else all of the option
    [data-rule-layer]          empty, over all of the stage: what leaves is drawn here
```

## Invariants

- `update(change)`: reads places, runs `change`, plays in a microtask (signal writes inside an event handler flush after it). One `update` per change: choice + closing together.
- Same line, < 56 px: slides. Other line: ghost leaves in `[data-rule-layer]`, word arrives. Nothing crosses text.
- Chosen option: plate and words fly separately (260 / 28), so letters are scaled evenly, the plate not.
- Options come out of the slot 22 ms apart, go back into it. Height of the stage is animated.
- Own listbox keys, not `../listbox`: the option element has to fly into the sentence, and the list stands in the card, not in an overlay. Roles are the ui's.
- Left / right follow the direction of the list. Typeahead 700 ms.
- Content of an option, a control and the rest is the app's. Typeahead reads `data-text`, else the text; what flies = `[data-rule-option-text]`, else the whole option. No stage or layer = nothing moves, nothing throws.
- Press outside closes. A press in a `[data-rivet-portal]` that does not hold the rule (list of a Select, a calendar) belongs to the open `control`; an open listbox has no such thing and closes.
- Ghosts: no ids; clone without the `data-rule-word` / `-slot` / `-option` names (styles by class, never by these), `border-box`, laid out in their own size and drawn with `scale` when caught mid-flight (else the words break anew). The page may move with the height of the stage: everything is read before anything is animated, `shift` = that move.
- Every animation is a browser animation; interrupted = the next `update` measures from where things are seen.
- An option with `aria-disabled="true"` stays in the list and is not taken.

## Tests

- `../tests/rule-sentence.test.ts`, `../tests/rule-sentence.browser.test.tsx`, parts of the ui in `../tests/home-parts.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
