---
title: RuleSentence
description: "An automation one can read. Its coloured words are pickers, and the whole sentence can be tried out."
template: reference
status: experimental
related: [components/scene-button, components/inline-select, components/device-tile]
---

Use it for a rule of a home with a few parts: when, if, what. For a rule with branches and loops, build an editor. For one choice inside a text, use [InlineSelect](/components/inline-select/).

The behaviour alone, for your own markup: [`@rivetjs/cdk/rule-sentence`](site:cdk/foundations/rule-sentence/).

## Usage

```tsx
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
```

::example{id=rule-sentence-basic}

## Anatomy

```tsx
import { RuleSentence } from "@rivetjs/ui/rule-sentence";

export default () => (
  <RuleSentence
    name="Evening light"
    parts={["When ", { slot: "when" }, " switch the lamps on"]}
    slots={[{ id: "when", label: "Trigger", value: "sunset", options: [{ value: "sunset", text: "the sun sets" }] }]}
  >
    <RuleSentence.Header>
      <RuleSentence.Name />
      <RuleSentence.Switch />
    </RuleSentence.Header>
    <RuleSentence.Sentence>
      <RuleSentence.Runs>{(run) => <RuleSentence.Run run={run()} />}</RuleSentence.Runs>
      <RuleSentence.Options>{(option) => <RuleSentence.Option option={option()} />}</RuleSentence.Options>
    </RuleSentence.Sentence>
    <RuleSentence.Footer>
      <RuleSentence.Status />
      <RuleSentence.TryButton />
    </RuleSentence.Footer>
  </RuleSentence>
);
```

Without children the root draws all of them, as far as there is something for them: a switch with `onEnabledChange`, a button with `onTry`. The words and the slots of the `Sentence` are always ours, because they move around each other.

## Examples

### Your own control

::example{id=rule-sentence-control}

`control` gets `value()`, `change(value)` and `close()` of its slot. It is made when the slot opens, and stays the same element while its value changes the sentence.

### A Select in a Slot

::example{id=rule-sentence-select}

The slot stays open while a list, a menu or a calendar of its control is used, also when that lies elsewhere on the page.

### Custom Options

::example{id=rule-sentence-custom-options}

`defaultChildren()` is the text that flies into the sentence. Data of your own goes by the `value` of the option.

### Custom Header

::example{id=rule-sentence-custom-header}

### Custom Runs

::example{id=rule-sentence-custom-runs}

### Saved, or not

::example{id=rule-sentence-answer}

### Languages

::example{id=rule-sentence-languages}

## Customization

### Tailwind CSS

::example{id=rule-sentence-custom-styles}

### Global CSS

```css
@layer components {
  .rule-sentence {
    --rule-sentence-size: 17px;
    --rule-sentence-slot: var(--warning-soft);
  }

  .rule-sentence__run-when {
    @apply font-mono;
  }
}
```

The variables are set on the root, so give them to `.rule-sentence` itself, not to a parent.

## Decisions

- The sentence is data in the word order of its language: words, and slots anywhere between them. Do not build it from translated pieces, write one list of parts per language.
- `before` and `after` of a slot are words that are there only together with its value: the "and" of a condition.
- A slot with `noneText` may be empty. Then it is a plus button with the name in `addLabel`.
- Return a promise from `onChange`: the new word is pale until it is saved. If it fails, the old one comes back and the line below says so.
- A chosen option flies into the sentence. Words on the same line slide, words that change their line leave and arrive, so nothing crosses the text.
- `onTry` asks your home what the rule would do now, and returns the steps, all at once or one by one from an async iterable. Each step lights its slot. `isMet: false` stops there and says why. Nothing is switched.
- `preventDefault()` in an `onClick` or `onKeyDown` of yours keeps our part from acting.
- `runs` stand below while nothing is open. Leave the failed ones in: they are why people come here.

## Styling Reference

### CSS Classes

- `.rule-sentence` - The rule. It has no card of its own.
- `.rule-sentence__head`, `.rule-sentence__name` - The name and the switch.
- `.rule-sentence__text`, `.rule-sentence__word`, `.rule-sentence__slot`, `.rule-sentence__plate`, `.rule-sentence__value` - The sentence.
- `.rule-sentence__options`, `.rule-sentence__option`, `.rule-sentence__control` - An open slot.
- `.rule-sentence__runs`, `.rule-sentence__run`, `.rule-sentence__run-when`, `.rule-sentence__run-text`, `.rule-sentence__foot`, `.rule-sentence__status`, `.rule-sentence__try` - Below it.

### CSS Variables

- `--rule-sentence-size` - Letters of the sentence. 21px.
- `--rule-sentence-slot`, `--rule-sentence-open`, `--rule-sentence-ink` - A slot, an open one, and its words.

### Data Attributes

- `[data-open]` - A slot is open. `[data-disabled]` - The rule is switched off.
- `[data-empty]`, `[data-lit]`, `[data-stopped]` on a slot.
- `[data-failed]` on a run, `[data-bad]` on the status.
- `[data-icon="on" | "off"]` - The two icons of the button.
- `[data-slot="rule-sentence"]`.

## API Reference

See the [full module API](/api/rivetjs/ui/rule-sentence/) for every named export and prop type.

### RuleSentence

| Prop              | Type                                               | Default | Description                                    |
| ----------------- | -------------------------------------------------- | ------- | ---------------------------------------------- |
| `name`            | `string`                                           | -       | Name of the rule. Without it give `aria-label` |
| `parts`           | `(string \| { slot, before?, after? })[]`          | -       | The sentence, in the order of its language     |
| `slots`           | `RuleSlot[]`                                       | -       | What stands in it, see below                   |
| `onChange`        | `(slot: string, value: string \| null) => unknown` | -       | Another value was chosen                       |
| `isEnabled`       | `boolean`                                          | `true`  | The rule is switched on                        |
| `onEnabledChange` | `(isEnabled: boolean) => unknown`                  | -       | The switch. Without it there is none           |
| `next`            | `string`                                           | -       | When it runs next                              |
| `runs`            | `{ when, text, isFailed? }[]`                      | -       | What it did lately, the newest first           |
| `onTry`           | `() => RuleSteps`                                  | -       | Try it out. Without it there is no button      |
| `labels`          | `Partial<RuleSentenceLabels>`                      | English | Words in another language                      |

### Parts

Every part takes `class`, `style`, `ref`, attributes and handlers of its element.

| Part                       | Own props                                       | Its function child gets                                               |
| -------------------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| `Header`, `Name`, `Footer` | -                                               | `RuleSentenceState`                                                   |
| `Switch`                   | those of [Switch](/components/switch/)          | -                                                                     |
| `Sentence`                 | children: below the words, `Runs` and `Options` | `RuleSentenceState`                                                   |
| `Options`                  | -                                               | `() => { value, text }`, once for each                                |
| `Option`                   | `option`                                        | `option()`, `text()`, `isSelected()`, `choose()`, `defaultChildren()` |
| `Runs`                     | -                                               | `() => RuleRun`, once for each                                        |
| `Run`                      | `run`                                           | `run()`, `defaultChildren()`                                          |
| `Status`, `TryButton`      | -                                               | the state and `defaultChildren()`                                     |

### RuleSentenceState and useRuleSentence()

The hook works in any component inside of a `RuleSentence`.

| Member                                 | What it is                                                    |
| -------------------------------------- | ------------------------------------------------------------- |
| `valueOf(slot)`, `textOf(slot)`        | What a slot is asked to be, else what it is, and its words    |
| `sentence()`                           | All of it, as it is read out                                  |
| `openSlot()`, `open(slot \| null)`     | The open slot. Opens one or closes it                         |
| `change(slot, value)`                  | Asks for another value: `onChange` is called                  |
| `isEnabled()`, `setEnabled(isEnabled)` | The switch                                                    |
| `asked()`, `isUnanswered()`            | What is not saved yet, and that the last change was not saved |
| `isTrying()`, `tryOut()`, `stop()`     | The try-out                                                   |
| `status()`, `isBad()`                  | The line below the sentence, and that it is bad news          |

### RuleSlot

| Prop       | Type                | Default    | Description                           |
| ---------- | ------------------- | ---------- | ------------------------------------- |
| `id`       | `string`            | -          | The name used in `parts`              |
| `label`    | `string`            | -          | What it is about, for a screen reader |
| `value`    | `string \| null`    | -          | What is set                           |
| `options`  | `{ value, text }[]` | -          | What there is to choose from          |
| `control`  | `(slot) => Content` | -          | A control of yours instead of options |
| `text`     | `string`            | the option | What the slot says                    |
| `noneText` | `string`            | -          | The option that takes the value away  |
| `addLabel` | `string`            | `label`    | Name of the empty slot                |

### Labels

| Label            | Default               |
| ---------------- | --------------------- |
| `tryOut`, `stop` | Try it, Stop          |
| `trying`         | As if it happened now |
| `off`            | Off                   |
| `unsaved`        | Not saved. Try again  |
| `untried`        | Could not try it      |
| `runs`           | Last runs             |
| `enabled`        | Enabled               |

## Accessibility

- The sentence is read as one. Each slot is a button with its label and its value, and opens a list.
- In the list: arrow keys, Home, End, the first letters, Enter or Space to choose, Escape to leave. The focus goes back to the slot.
- What a try-out finds is read out, also without a `Status` in your layout.
- An `Option` is one option of a list: no buttons or links in it. Its name is its text, whatever you draw.
- With reduced motion everything is at its new place at once. A try-out still goes from slot to slot.

## Related Components

- [CellSlider](/components/cell-slider/): For a slot with a number, as `control`.
- [TvRemote](/components/tv-remote/): What a rule talks about, see the film night there.
- [SceneButton](/components/scene-button/): Several devices with one press.
- [InlineSelect](/components/inline-select/): One choice inside a text.
