---
title: CardDeck
description: "A stack of cards to throw left or right, with the speed and turn of the hand, and undo."
template: reference
status: experimental
related: [components/select-grid, components/carousel, components/empty-state, components/toast]
---

Use it for one quick decision after another: keep or bin, yes or no, now or later. It is good for twenty things and tiring for two hundred. To look through pictures without deciding, use [Carousel](/components/carousel/).

## Usage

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
        {recipe.name}
      </CardDeck.Card>
    )}
  </CardDeck>
);
```

The key of an item is its `id`; use `by` for another one. `renderActions` is a function because the buttons need the deck around them. A `Mark` appears while the card is pulled to its side. Give the deck the width of the screen on a phone: a thrown card leaves through its edge. When a picture fills the card, add `class="bg-transparent"` so that the surface does not shine through at the round corners.

## Examples

### Plan the week

::example{id=card-deck-recipes}

`swiped` holds the cards that are gone and where they went. The list of planned breakfasts is read from it, and an empty array starts again. `items` stays the same all the time.

### Undo from outside

::example{id=card-deck-photos}

Take a card out of `swiped` and it flies back from the side it went to. The undo button does that with the last one.

## Many cards

Only the top three cards are in the page, and the ones that still fly. Items can be added to the end of `items` at any time.

## With other components

- [Toast](/components/toast/): Undo for the decision that throws something away.
- [EmptyState](/components/empty-state/): What comes after the last card.
- [ProgressBar](/components/progress-bar/): How many are left.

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

### Data Attributes

- `[data-top]` on a place - The card that can be thrown.
- `[data-gone="left" | "right"]` on a place - Thrown and still in sight.
- `[data-swiping]` on a card - Under the finger or in flight.
- `[data-slot]`: `card-deck`, `card-deck-stack`, `card-deck-place`, `card-deck-card`, `card-deck-mark`, `card-deck-empty`, `card-deck-actions`, `card-deck-action`, `card-deck-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/card-deck/) for every named export and prop type.

### CardDeck

| Prop               | Type                                                     | Default    | Description                                      |
| ------------------ | -------------------------------------------------------- | ---------- | ------------------------------------------------ |
| `items`            | `readonly T[]`                                           | -          | Every card, also the ones that are gone          |
| `by`               | `(item: T) => string`                                    | `item.id`  | The key of an item                               |
| `textValue`        | `(item: T) => string`                                    | -          | What a screen reader calls the card              |
| `children`         | `(item: T) => Content`                                   | -          | One `CardDeck.Card`                              |
| `renderActions`    | `() => Content`                                          | -          | Below the pile: `CardDeck.Actions`               |
| `renderEmptyState` | `() => Content`                                          | -          | When every card is gone                          |
| `swiped`           | `readonly SwipedCard[] \| Signal<readonly SwipedCard[]>` | -          | The cards that are gone, the last one at the end |
| `defaultSwiped`    | `readonly SwipedCard[]`                                  | `[]`       | Gone at the start                                |
| `onSwipedChange`   | `(swiped: readonly SwipedCard[]) => void`                | -          | A card left or came back                         |
| `onSwipe`          | `(key: string, direction: "left" \| "right") => void`    | -          | A card was thrown                                |
| `onUndo`           | `(key: string) => void`                                  | -          | The undo button brought a card back              |
| `announcement`     | `(name, position, total) => string`                      | in English | What a screen reader hears after each card       |
| `isDisabled`       | `boolean`                                                | `false`    | Cards stay where they are                        |
| `isSilent`         | `boolean`                                                | `false`    | No vibration at the mark                         |

### CardDeck.Action

| Prop         | Type                          | Default | Description                           |
| ------------ | ----------------------------- | ------- | ------------------------------------- |
| `action`     | `"left" \| "right" \| "undo"` | -       | Throw the top card, or bring one back |
| `aria-label` | `string`                      | -       | What it means here: "Skip", "Save"    |

### CardDeck.Mark

| Prop   | Type                | Default | Description                    |
| ------ | ------------------- | ------- | ------------------------------ |
| `side` | `"left" \| "right"` | -       | Shown when pulled to this side |

`Card` and `Actions` take the props of a `div`. For your own markup, use [`attachCardDeck`](https://cdk.rivetjs.severyn.pro/foundations/card-deck/).

## Accessibility

- Always give the buttons: throwing needs a finger. They keep the focus, also after the last card.
- A screen reader hears the name of the next card and its place: "Curry, 3 of 8". Translate it with `announcement`.
- Only the top card can be reached. The ones below are inert.
- Do not let colour or side say it alone: name the buttons after what they do.
- Left and right are sides of the screen, also in right to left pages.
- With reduced motion a card is gone, or back, at once.

## Related Components

- [Carousel](/components/carousel/): Look through without deciding.
- [SelectGrid](/components/select-grid/): Decide about many at once.
- [SwipeActions](/components/swipe-actions/): The same movement on list rows.
