---
title: CardDeck
description: "A stack of cards to throw left or right, with the speed and turn of the hand, and undo."
template: reference
status: experimental
related: [components/select-grid, components/carousel, components/empty-state, components/toast]
---

Use it for one quick decision after another: keep or bin, yes or no, now or later. It is good for twenty things and tiring for two hundred. To look through pictures without deciding, use [Carousel](/components/carousel/). For the behavior in your own markup, use [`attachCardDeck`](site:cdk/foundations/card-deck/).

## Usage

```tsx
import { CardDeck } from "@rivetjs/ui/card-deck";
```

::example{id=card-deck-basic}

Pull a card past the mark and let go, or flick it. It leaves with the speed of the hand and turns the way it was held. The buttons do the same.

## Anatomy

```tsx
import { CardDeck } from "@rivetjs/ui/card-deck";

export default () => (
  <CardDeck
    items={[{ id: "soup", name: "Tomato soup" }]}
    textValue={(recipe) => recipe.name}
    renderEmptyState={() => "That was all."}
    renderActions={() => (
      <CardDeck.Actions aria-label="Decide">
        <CardDeck.Action action="left" aria-label="Skip" />
        <CardDeck.Action action="undo" aria-label="Undo" />
        <CardDeck.Action action="right" aria-label="Save" />
      </CardDeck.Actions>
    )}
  >
    {(recipe) => (
      <CardDeck.Card>
        <CardDeck.Mark side="right">Yes</CardDeck.Mark>
        {recipe().name}
      </CardDeck.Card>
    )}
  </CardDeck>
);
```

The function gets the item as a function, so a card stays and shows a new price when `items` changes. The key of an item is its `id`; use `by` for another one.

For another order, put the parts in the deck yourself. The function that draws a card then goes into `CardDeck.Stack`:

```tsx
import { CardDeck } from "@rivetjs/ui/card-deck";

export default () => (
  <CardDeck items={recipes} textValue={(recipe) => recipe.name}>
    <CardDeck.Action action="undo">Undo</CardDeck.Action>
    <CardDeck.Stack>{(recipe: () => Recipe) => <CardDeck.Card>{recipe().name}</CardDeck.Card>}</CardDeck.Stack>
  </CardDeck>
);
```

## Examples

### Disabled

::example{id=card-deck-disabled}

`defaultSwiped` are the cards that are gone at the start.

### Custom Card

::example{id=card-deck-custom-card}

While `onProgress` is set, `--card-deck-progress` on the card goes from `-1` to `1`. The second argument of the function tells which place a card has.

### Buttons on the Card

::example{id=card-deck-inline-actions}

A `CardDeck.Action` works anywhere in the deck. `useCardDeck()` gives the same to your own components.

### Other Languages

::example{id=card-deck-languages}

### Undo from Outside

::example{id=card-deck-photos}

Take a card out of `swiped` and it flies back from the side it went to. The undo button does that with the last one.

### Plan the Week

::example{id=card-deck-recipes}

`swiped` holds the cards that are gone and where they went. The list of planned breakfasts is read from it, and an empty array starts again. `items` stays the same all the time.

## Customization

### Tailwind CSS

::example{id=card-deck-custom-styles}

### Global CSS

```css
@layer components {
  .card-deck__card {
    @apply border border-border shadow-none;
  }

  .card-deck__action {
    @apply rounded-lg;
  }
}
```

## Decisions

- Only the top three cards are in the page, and the ones that still fly. Items can be added to the end of `items` at any time.
- A card goes when it was pulled past the mark, or flicked. A slow short pull brings it back.
- A thrown card leaves through the edge of the deck, so give it the width of the screen on a phone.
- When a picture fills the card, add `class="bg-transparent"`, so that the surface does not shine through at the round corners.
- The hand feels a tick at the mark, where the device can do that. `isSilent` turns it off.
- The deck keeps its height when the last card has left.

## Styling Reference

### CSS Classes

- `.card-deck` - The whole. Clips thrown cards at its sides.
- `.card-deck__stack` - The pile.
- `.card-deck__place` - A place in the pile, with one card.
- `.card-deck__card` - The card that is thrown.
- `.card-deck__mark` - What letting go would mean.
- `.card-deck__empty` - In place of the pile.
- `.card-deck__actions`, `.card-deck__action` - The buttons.

### CSS Variables

- `--card-deck-width` - Widest a card gets. `18rem`.
- `--card-deck-radius` - Corners of a card.
- `--card-deck-place` - `0` on top, then `1` and `2`. Set by the component.
- `--card-deck-progress` - `-1` to `1`, on a place while its card moves. Set by the component when there is an `onProgress`.

### Data Attributes

- `[data-top]` on a place - The card that can be thrown.
- `[data-gone="left" | "right"]` on a place - Thrown and still in sight.
- `[data-swiping]` on a card - Under the finger or in flight.
- `[data-slot]`: `card-deck`, `card-deck-stack`, `card-deck-place`, `card-deck-card`, `card-deck-mark`, `card-deck-empty`, `card-deck-actions`, `card-deck-action`, `card-deck-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/card-deck/) for every named export and prop type.

### CardDeck

| Prop               | Type                                                              | Default    | Description                                                     |
| ------------------ | ----------------------------------------------------------------- | ---------- | --------------------------------------------------------------- |
| `items`            | `readonly T[]`                                                    | -          | Every card, also the ones that are gone                         |
| `by`               | `(item: T) => string`                                             | `item.id`  | The key of an item                                              |
| `textValue`        | `(item: T) => string`                                             | -          | What a screen reader calls the card                             |
| `children`         | `(item: () => T, state: CardDeckItemState) => Content \| Content` | -          | One `CardDeck.Card`, or your own layout with a `CardDeck.Stack` |
| `renderActions`    | `() => Content`                                                   | -          | Below the pile: `CardDeck.Actions`                              |
| `renderEmptyState` | `() => Content`                                                   | -          | When every card is gone                                         |
| `swiped`           | `readonly SwipedCard[] \| Signal<readonly SwipedCard[]>`          | -          | The cards that are gone, the last one at the end                |
| `defaultSwiped`    | `readonly SwipedCard[]`                                           | `[]`       | Gone at the start                                               |
| `onSwipedChange`   | `(swiped: readonly SwipedCard[]) => void`                         | -          | A card left or came back                                        |
| `onSwipe`          | `(key: string, direction: "left" \| "right") => void`             | -          | A card was thrown                                               |
| `onUndo`           | `(key: string) => void`                                           | -          | The undo button brought a card back                             |
| `onProgress`       | `(progress: number, key: string) => void`                         | -          | How far a card is: `-1` to the left, `1` to the right           |
| `announcement`     | `(name, position, total) => string`                               | in English | What a screen reader hears after each card                      |
| `isDisabled`       | `boolean`                                                         | `false`    | Cards stay where they are                                       |
| `isSilent`         | `boolean`                                                         | `false`    | No vibration at the mark                                        |

Also takes `div` props.

### CardDeck.Stack

| Prop       | Type                                                   | Default | Description                        |
| ---------- | ------------------------------------------------------ | ------- | ---------------------------------- |
| `children` | `(item: () => T, state: CardDeckItemState) => Content` | -       | Draws an item: one `CardDeck.Card` |

`state` has `isTop()`, `place()` (`0` on top, then `1` and `2`) and `act(action)`.

### CardDeck.Action

| Prop         | Type                          | Default    | Description                                                     |
| ------------ | ----------------------------- | ---------- | --------------------------------------------------------------- |
| `action`     | `"left" \| "right" \| "undo"` | -          | Throw the top card, or bring one back                           |
| `aria-label` | `string`                      | -          | What it means here: "Skip", "Save". Not needed with words in it |
| `render`     | `(props, state) => Element`   | a `button` | Your own element                                                |

An `onClick` that calls `preventDefault()` keeps the card.

### CardDeck.Mark

| Prop   | Type                | Default | Description                    |
| ------ | ------------------- | ------- | ------------------------------ |
| `side` | `"left" \| "right"` | -       | Shown when pulled to this side |

`Card` and `Actions` take the props of a `div`.

### useCardDeck

For any component inside of `CardDeck`.

| Member        | Type                  | Description                                        |
| ------------- | --------------------- | -------------------------------------------------- |
| `can(action)` | `boolean`             | There is a card to throw, or one to bring back     |
| `act(action)` | -                     | `"left"`, `"right"` or `"undo"`, as the buttons do |
| `position()`  | `number`              | Which card is on top, from `1`                     |
| `total()`     | `number`              | How many there are                                 |
| `top()`       | `string \| undefined` | The key of the card on top                         |

## Accessibility

- Always give the buttons: throwing needs a finger. They keep the focus, also after the last card.
- A screen reader hears the name of the next card and its place: "Curry, 3 of 8". Translate it with `announcement`.
- Only the top card can be reached. The ones below are inert.
- Do not let colour or side say it alone: name the buttons after what they do.
- Left and right are sides of the screen, also in right to left pages.
- With reduced motion a card is gone, or back, at once.

## Related Components

- [Toast](/components/toast/): Undo for the decision that throws something away.
- [EmptyState](/components/empty-state/): What comes after the last card.
- [Carousel](/components/carousel/): Look through without deciding.
- [SelectGrid](/components/select-grid/): Decide about many at once.
- [SwipeActions](/components/swipe-actions/): The same movement on list rows.
