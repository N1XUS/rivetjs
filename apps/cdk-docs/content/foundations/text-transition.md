---
title: Text transition
description: "Swaps a short text with an animation and rolls digits to a new number."
template: guide
status: experimental
related: [foundations/effects, foundations/i18n, foundations/chat]
---

`@rivetjs/cdk/text-transition` changes the text of an element with motion. `swapText` replaces a short text, `rollNumber` turns the digits of a formatted number. Both work on any element that holds the text alone, and both can be called again at any moment.

## Import and example

```tsx check
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import { rollNumber, stopNumberRoll, stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";

export function Cart() {
  const count = signal(1);
  const total = ref<HTMLSpanElement>();
  const label = ref<HTMLSpanElement>();
  onCleanup(() => {
    const [number, text] = untrack(() => [total(), label()]);
    if (number) stopNumberRoll(number);
    if (text) stopTextSwap(text);
  });
  const add = () => {
    count.set(count() + 1);
    rollNumber(total()!, `$${count() * 24}`);
    swapText(label()!, count() > 2 ? "Free delivery" : "Delivery $5", { animation: "letters" });
  };
  return (
    <p>
      <span ref={total}>$24</span> <span ref={label}>Delivery $5</span> <button onClick={add}>Add one</button>
    </p>
  );
}
```

The functions own the text node from the first call on: do not bind the same text to a signal as well.

## API

| Export            | Signature                                 | Does                                                                                                                                 |
| ----------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `swapText`        | `(element, text, { animation }?) => void` | Changes the text. `animation`: `"blur"` (default), `"letters"`, `"status"`, `"roll"`, `"pop"`, `sharedLetters` or a `TextAnimation`. |
| `stopTextSwap`    | `(element) => void`                       | Ends a running swap; the final text stands there. Call it when the element goes away.                                                |
| `rollNumber`      | `(element, text, options?) => void`       | Rolls the digits to `text`, a formatted number.                                                                                      |
| `stopNumberRoll`  | `(element) => void`                       | Ends a running roll.                                                                                                                 |
| `TEXT_ANIMATIONS` | `Record<name, TextAnimation>`             | The presets as recipes, to copy from.                                                                                                |
| `sharedLetters`   | `TextAnimation`                           | A recipe to pass as `animation`: equal letters travel. Costs nothing until it is imported.                                           |
| `pairLetters`     | `(from, to) => Map<number, number>`       | Which letters go on: index in `to` to index in `from`. For an animation of your own.                                                 |

### TextAnimation

| Field      | Type                           | Default   | Notes                                                                                                   |
| ---------- | ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------- |
| `by`       | `"text" \| "word" \| "letter"` | `"text"`  | What moves as one piece.                                                                                |
| `stagger`  | `number`                       | `0`       | Delay between pieces in ms.                                                                             |
| `spread`   | `number`                       | `640`     | The last piece starts at most this much later than the first, in ms.                                    |
| `duration` | `number`                       | `320`     | Time of one piece in ms.                                                                                |
| `from`     | `{ y?, blur?, scale? }`        | none      | Where new text comes from. `y`: a number in `em` or a CSS length. Old text leaves to the opposite side. |
| `delay`    | `number`                       | `0`, `40` | When new text starts, in ms. `40` for words and letters.                                                |
| `leave`    | `{ duration?, stagger? }`      | quicker   | How old text leaves. By default in 65 % of the time of the new text.                                    |
| `keep`     | `number`                       | `1`       | With letters: how many equal ones at the start it takes for them to stand still.                        |
| `share`    | `LetterSharing`                | none      | With letters: equal ones go to their new places. Take it from `sharedLetters.share`.                    |

### RollNumberOptions

| Field           | Type                 | Default              | Notes                                                                        |
| --------------- | -------------------- | -------------------- | ---------------------------------------------------------------------------- |
| `value`         | `number`             | read from the digits | The number behind the text: more goes up, less goes down.                    |
| `previousValue` | `number`             | read from the digits | The number shown before, for the first change.                               |
| `decimal`       | `string`             | `"."`                | Decimal separator in `text`, so digits keep their place.                     |
| `motion`        | `"turn" \| "step"`   | `"turn"`             | A wheel through the digits between, or straight to the next one.             |
| `delay`         | `number`             | `0`                  | Milliseconds before digits that rest begin.                                  |
| `stagger`       | `number`             | `0`                  | Milliseconds from one changed digit to the next, left to right.              |
| `align`         | `"point" \| "start"` | `"point"`            | `"start"` for a number that is typed: digits keep their place from the left. |

## Behaviour

- **Rolling rows are locked.** With `roll`, the old and the new letter of a column travel together: no gap, no overlap.
- **Several numbers.** "1 h 59 min" or "12/20" keeps its words in place: each number in the text has its own places.
- **One direction.** A number that grows sends all its digits up, one that gets smaller all of them down, whatever the single digit does. `swapText` keeps the rule for a number inside words: "3 / 8" to "2 / 8" comes from above.
- **Momentum.** Digit wheels are springs. A new value moves only their target; speed and position stay.
- **Places, not positions.** 999 → 1,000 keeps units, tens and hundreds and adds the thousand on the left. Digits of any script turn.
- **Readable speed.** At most 0.65 rows per frame; whole turns are left out.
- **Shared letters.** With `sharedLetters`, the longest run of equal letters in the same order goes on first, then what is left over, nearest first. Case counts, spaces stay out of it. Of two that pass each other one goes over the line and the other under it. Joined scripts (Arabic, Devanagari and their relatives) move as a whole.
- **Width.** The element grows or shrinks to the new text. If it has a width of its own, pass `hasOwnWidth: true`: nothing is measured or moved for it.
- **Interruption.** `swapText` reads where every piece is and leaves from there.
- **Long text** (above 48 letters) moves by words. Several lines and right-to-left text move as a whole; right-to-left letters in a number change at once. In a right-to-left page a text that starts with a number and goes on with words (`640 Mbps`) moves as a whole too, because the browser shows its words first; a number roll keeps that order.
- **Width** is animated on the element, so neighbours follow. Put padding on a parent.

## Accessibility

- The element carries the final text from the first frame. The motion is drawn in an `aria-hidden` layer (`data-text-stage`) that is removed at the end: one text node is left, which can be selected and searched.
- In a live region the text is spoken once.
- `prefers-reduced-motion`, forced colours, a hidden tab or a browser without `element.animate`: the text changes at once.

## Styling

For numbers set `font-variant-numeric: tabular-nums` and `font-kerning: none`: columns and resting text then take the same space. The layer uses inline styles only and inherits font and colour. Gradient text (`background-clip: text`) is not supported while it moves.

## Resumability

Browser only: call them from handlers or client effects. Nothing runs at import time. The server prints the text itself.
