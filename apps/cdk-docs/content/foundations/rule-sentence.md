---
title: Rule sentence
description: "A sentence whose words go to their new places: slots open in place, a choice flies in, a try-out lights them."
template: guide
status: experimental
related: [foundations/gestures, foundations/text-transition, components/listbox]
---

A sentence with slots changes its length with every choice. `attachRuleSentence` lets the words go there: they slide on their line, and leave and arrive when the line is another one. For a finished one, use [`RuleSentence`](https://ui.rivetjs.severyn.pro/components/rule-sentence/) from `@rivetjs/ui`.

```tsx check
import { attachRuleSentence, focusRuleOptions, rulePieces, type RulePart, type RuleSentenceController } from "@rivetjs/cdk/rule-sentence";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { For, ref } from "@rivetjs/runtime/dom";

const PARTS: readonly RulePart[] = ["When ", { slot: "when" }, " switch the lamps on"];
const OPTIONS = ["the sun sets", "the door opens"];

export function Rule() {
  const root = ref<HTMLDivElement>();
  const when = signal(OPTIONS[0]!);
  const isOpen = signal(false);
  let rule: RuleSentenceController | undefined;
  const attach = () =>
    untrack(
      () =>
        (rule ??= attachRuleSentence(root()!, {
          onChoose: (_slot, option) =>
            rule!.update(() => {
              when.set(option.textContent!);
              isOpen.set(false);
            }),
          onClose: () => rule!.update(() => isOpen.set(false)),
        })),
    );
  const open = () => {
    attach().update(() => isOpen.set(true));
    queueMicrotask(() => focusRuleOptions(root()!));
  };
  onCleanup(() => rule?.destroy());
  return (
    <div ref={root} data-rule-sentence="" onKeyDown={(event) => attach().key(event)}>
      <div data-rule-stage="">
        <p data-rule-text="">
          <For each={rulePieces(PARTS, () => when())} by={(piece) => piece.key}>
            {(piece) =>
              piece().slot ? (
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isOpen()}
                  data-rule-word={piece().key}
                  data-rule-slot={piece().slot}
                  onClick={open}
                >
                  <span data-rule-plate="" />
                  <span data-rule-value="">{piece().text}</span>
                </button>
              ) : (
                <span data-rule-word={piece().key}>{piece().text} </span>
              )
            }
          </For>
        </p>
        <div data-rule-place="">
          {isOpen() ? (
            <div role="listbox" aria-label="Trigger" data-rule-options="when">
              {OPTIONS.map((text) => (
                <div role="option" tabIndex={-1} aria-selected={text === when()} data-rule-option="" onClick={(event) => attach().choose(event.currentTarget)}>
                  {text}
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div data-rule-layer="" />
      </div>
    </div>
  );
}
```

## One change at a time

`update(change)` looks where everything is, runs your change, and moves what has another place, other words, or is new or gone. Put everything that belongs together into one `update`: the choice and the closing of its list.

## Sentences as data

`rulePieces(parts, value)` cuts a sentence into words and slots. `parts` is the order of one language. `before` and `after` of a slot come and go with its value. `ruleText` is the whole sentence, for a screen reader.

## Trying it out

`tryOut(steps, onStep)` lights the slots of the steps one after another, 340 ms each. `steps` is a list, a promise of one, or an async iterable that says a step when it knows it. `isMet: false` stops there. `halt()` ends it, and the promise gives `undefined`.

## Parts

| Attribute                               | What it is                                                                                                                                                                  |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-rule-stage`                       | `position: relative`. Its height follows what is in it                                                                                                                      |
| `data-rule-word`                        | A key per word. The same key is the same word after a change                                                                                                                |
| `data-rule-slot`                        | On the button of a slot, with its id. Gets `data-lit` and `data-stopped`; `data-empty` is yours                                                                             |
| `data-rule-plate`, `data-rule-value`    | The surface of a slot and its words, so letters are not stretched                                                                                                           |
| `data-rule-rest`                        | What stands below while nothing is open                                                                                                                                     |
| `data-rule-options`, `data-rule-option` | What is open for a slot. Not only a list: any control. A list that it opens elsewhere on the page belongs to it                                                             |
| `data-rule-option-text`                 | The words of an option that has more in it: they fly into the sentence. `data-text` on the option is what typing finds                                                      |
| `data-rule-layer`                       | Empty, `position: absolute; inset: 0`, with the font of the sentence. What leaves is drawn here as a copy without its `data-rule-*` names: style words and options by class |
