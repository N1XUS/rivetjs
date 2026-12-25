# libs/cdk/rule-sentence

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/rule-sentence`: `attachRuleSentence(root, { onChoose, onClose })` → `{ update, choose, key, tryOut, halt, destroy }`, `focusRuleOptions`; `words.ts` = pure (`rulePieces`, `ruleText`). Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/rule-sentence`. DOM contract: header of `attach.ts`.

- `update(change)`: reads places, runs `change`, plays in a microtask (signal writes inside an event handler flush after it). One `update` per change: choice + closing together.
- Same line, < 56 px: slides. Other line: ghost leaves in `[data-rule-layer]`, word arrives. Nothing crosses text.
- Chosen option: plate and words fly separately (260 / 28), so letters are scaled evenly, the plate not.
- Options come out of the slot 22 ms apart, go back into it. Height of the stage is animated.
- Own listbox keys, not `../listbox`: the option element has to fly into the sentence, and the list stands in the card, not in an overlay. Roles are the ui's.
- Left / right follow the direction of the list. Typeahead 700 ms.
- Ghosts: clone without the `data-rule-word` / `-slot` / `-option` names (styles by class, never by these), `border-box`, laid out in their own size and drawn with `scale` when caught mid-flight (else the words break anew). The page may move with the height of the stage: everything is read before anything is animated, `shift` = that move.
- Every animation is a browser animation; interrupted = the next `update` measures from where things are seen.
- Tests: `../tests/rule-sentence.test.ts`, `../tests/rule-sentence.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
