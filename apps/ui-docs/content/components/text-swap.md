---
title: TextSwap
description: "Changes a short text with a transition: blur, letters, status, roll, pop, shared letters or your own."
template: reference
status: experimental
related: [components/animated-number, components/copy-button, components/streaming-text, components/button, showcase/voice]
---

Use it where one short text replaces another in the same place: the label of a button, a status line, the current step. The text moves instead of blinking, the box follows its width, and a change that comes mid-motion goes on from what is on screen.

## Usage

::example{id=text-swap-basic}

## Anatomy

```tsx
import { signal } from "@rivetjs/reactivity";
import { TextSwap } from "@rivetjs/ui/text-swap";

export default () => {
  const state = signal("Save");
  return <TextSwap animation="letters">{state()}</TextSwap>;
};
```

The children are the text: strings and numbers, live. Elements inside are read as their text.

## Examples

### Save button

A button that reports its own progress keeps the reader's eyes in one place. Announce the end in a `role="status"` line: a changed button label is not spoken on its own.

::example{id=text-swap-save-button}

### Shared letters

With `animation={sharedLetters}`, letters both texts have go to their new places and the others change around them. It is not a preset name but a recipe you import from `@rivetjs/cdk/text-transition`, so only pages that use it load it.

::example{id=text-swap-shared}

### Your own animation

A recipe says what moves (`by`), where new text comes from (`from`) and how far apart the pieces start (`stagger`). Old text leaves to the opposite side.

::example{id=text-swap-builder}

## With other components

[CopyButton](/components/copy-button/) uses it for its label. For digits, [AnimatedNumber](/components/animated-number/) rolls each place on its own.

## Which animation

- `blur` (default): the whole text; calm, for status lines.
- `letters`: letter by letter; for labels of one to three words. Letters both texts start with stand still: Saving → Saved moves only the end.
- `status`: letter by letter, and the old words are gone before the new ones can be read; for a line that says how things stand. Of a count ("2 of 4") only the digit moves.
- `roll`: the old and the new letter turn like a counter, locked together; for days, times, short codes.
- `pop`: words grow in; for a message that should be noticed.
- `sharedLetters` (imported): equal letters travel, wherever they are; for one word that becomes another one. Case counts. Two that pass each other step a little aside. Without a common letter it is a change letter by letter, and joined scripts such as Arabic or Hindi move as a whole.

Texts above 48 letters move word by word. Text of several lines and right-to-left text moves as a whole, so its letters stay joined. In a right-to-left page so does a text like `640 Mbps`: the browser shows its words first.

## Styling Reference

### CSS Classes

- `.swap-text` - An inline block; inherits every text style. Keep padding on a parent: the element's width is animated.

### Data Attributes

- `[data-empty="true"]` - There is no text now.
- `[data-slot="text-swap"]`
- `[data-text-stage]` - The hidden layer that draws the motion; it exists only while the text changes.

## API Reference

See the [full module API](/api/rivetjs/ui/text-swap/) for every named export and prop type.

### TextSwap

| Prop        | Type                                                      | Default  | Description                 |
| ----------- | --------------------------------------------------------- | -------- | --------------------------- |
| `children`  | `Content`                                                 | -        | The text                    |
| `animation` | `"blur" \| "letters" \| "status" \| "roll" \| "pop" \| TextAnimation` | `"blur"` | A preset, `sharedLetters` or your own recipe |
| `class`     | `string`                                                  | -        | Additional CSS classes      |

Also takes `span` props.

### TextAnimation

| Field        | Type                           | Default  | Description                                                |
| ------------ | ------------------------------ | -------- | ---------------------------------------------------------- |
| `by`         | `"text" \| "word" \| "letter"` | `"text"` | What moves as one piece                                    |
| `stagger`    | `number`                       | `0`      | Delay between neighbouring pieces, in ms                   |
| `spread`     | `number`                       | `640`    | The last piece starts at most this much later, in ms       |
| `duration`   | `number`                       | `320`    | Time one piece takes, in ms                                |
| `delay`      | `number`                       | `0`      | When new text starts, in ms; words and letters `40`        |
| `leave`      | `{ duration?, stagger? }`      | quicker  | How old text leaves; by default in 65 % of the time        |
| `from.y`     | `number \| string`             | `0`      | Vertical offset: a number is `em`, a string any CSS length |
| `from.blur`  | `number`                       | `0`      | Blur in px                                                 |
| `from.scale` | `number`                       | `1`      | Scale                                                      |
| `keep`       | `number`                       | `1`      | Letters: how many equal ones at the start stand still      |
| `share`      | `boolean`                      | `false`  | Letters: equal ones travel to their new places             |

## Accessibility

- The element holds the final text from the first frame on; the moving letters are hidden from assistive technology. In a live region the text is spoken once, never letter by letter.
- With reduced motion or forced colours the text changes at once.

## Related Components

- [CopyButton](/components/copy-button/): Copy with a label that changes.
- [AnimatedNumber](/components/animated-number/): Digits that roll.
- [StreamingText](/components/streaming-text/): Text that grows at its end.
