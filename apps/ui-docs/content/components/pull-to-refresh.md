---
title: PullToRefresh
description: "Pull a list down to load it again: the ring fills with the pull, then spins until your promise settles."
template: reference
status: experimental
related: [components/swipe-actions, components/list-view, components/toast, components/spinner]
---

Use it for a list that gets new entries on top: messages, orders, news. For a list that updates by itself you do not need it.

## Usage

```tsx
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";
```

::example{id=pull-to-refresh-basic}

The ring is full exactly where letting go loads. The list stays down until the promise of `onRefresh` settles.

## Anatomy

```tsx
import { PullToRefresh } from "@rivetjs/ui/pull-to-refresh";

export default () => (
  <PullToRefresh class="h-96 overflow-y-auto" onRefresh={() => fetch("/api/news")}>
    <ul>
      <li>The rows</li>
    </ul>
  </PullToRefresh>
);
```

## Which element scrolls

- With a height and `overflow-y-auto`, `PullToRefresh` is the scroll container.
- Inside another scroll container it follows that one.
- Without any it follows the page.

There is no option for it. A pull starts where the list is at its top. A finger that scrolls up and comes to the top goes on into the pull without lifting, and back into the scroll the same way. A list that only runs on to its top after the finger has left does not reload.

## Examples

### Orders

::example{id=pull-to-refresh-orders}

Pulls go down and [SwipeActions](/components/swipe-actions/) go sideways, so both work on the same row. New rows take the place of the ring, and the rows that were there stay where they are.

The button in the header loads the same list. Keep the state yourself with `isRefreshing`, and both of them show it.

### Custom Indicator

::example{id=pull-to-refresh-custom-indicator}

As a function `indicator` hears when letting go loads and when it does. `usePullToRefresh()` gives the same to parts of your own in the list.

### Whole Page

::example{id=pull-to-refresh-page}

`indicator` takes the place of the ring, `null` leaves it empty. `--pull-progress` on it goes from `0` to `1`, and beyond while the list is pulled further. For anything outside the indicator use `onProgress`.

## Customization

### Tailwind CSS

::example{id=pull-to-refresh-custom-styles}

### Global CSS

```css
@layer components {
  .pull-to-refresh__indicator {
    color: var(--color-violet-600);
  }

  .pull-to-refresh__ring circle {
    stroke-width: 2;
  }
}
```

## When loading fails

The list goes back when the promise settles, also when it fails. The component does not know what to say about a failure: catch it in `onRefresh` and show a [Toast](/components/toast/).

## Decisions

- `hasButton={false}` takes the hidden button away. Do it only when the page has a refresh button of its own.
- With `isSelectable` a mouse selects text instead of pulling. It still has the button and the wheel.
- Where letting go loads the phone ticks. `isSilent` turns it off.

## Styling Reference

### CSS Classes

- `.pull-to-refresh` - The list with its scroll container.
- `.pull-to-refresh__indicator` - Holds the ring, 16 px from the top.
- `.pull-to-refresh__ring` - The ring and the spinner.
- `.pull-to-refresh__content` - What moves.
- `.pull-to-refresh__button` - For keyboards and screen readers. Shown when the keyboard is on it.
- `.pull-to-refresh__status` - The live region.

### CSS Variables

- `--pull-progress` on the indicator - `0` at rest, `1` where letting go loads.

### Data Attributes

- `[data-pulling]` on the list - Something moves.
- `[data-armed]` on the list - Letting go loads.
- `[data-refreshing]` on the list - It waits for the promise.
- `[data-slot]`: `pull-to-refresh`, `pull-to-refresh-button`, `pull-to-refresh-indicator`, `pull-to-refresh-ring`, `pull-to-refresh-content`, `pull-to-refresh-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/pull-to-refresh/) for every named export and prop type.

### PullToRefresh

| Prop                 | Type                                    | Default | Description                                                                |
| -------------------- | --------------------------------------- | ------- | -------------------------------------------------------------------------- |
| `onRefresh`          | `() => unknown`                         | -       | Loads. The spinner stays until the promise settles                         |
| `isRefreshing`       | `boolean`                               | -       | Shows the spinner while true. `onRefresh` then sets it                     |
| `isDisabled`         | `boolean`                               | `false` | No pull, and the button is off                                             |
| `isSilent`           | `boolean`                               | `false` | No vibration at the mark                                                   |
| `isSelectable`       | `boolean`                               | `false` | A mouse selects text instead of pulling. It keeps the button and the wheel |
| `indicator`          | `Content \| null \| (state) => Content` | -       | Takes the place of the ring. `null` for none                               |
| `indicatorClass`     | `string`                                | -       | Classes of the box around it                                               |
| `hasButton`          | `boolean`                               | `true`  | The button for keyboards and screen readers                                |
| `labels`             | `Partial<PullToRefreshLabels>`          | English | The words, see below                                                       |
| `onRefreshingChange` | `(isRefreshing: boolean) => void`       | -       | Loading started or ended                                                   |
| `onProgress`         | `(progress: number) => void`            | -       | Called while the list moves. `0` at rest, `1` at the mark. Read once       |

### usePullToRefresh

The `indicator` function gets the same.

| Member           | Type      | Description              |
| ---------------- | --------- | ------------------------ |
| `isArmed()`      | `boolean` | Letting go loads         |
| `isRefreshing()` | `boolean` | It waits for the promise |
| `refresh()`      | `void`    | The same as a pull       |

### Labels

| Label        | Default        | Description                                 |
| ------------ | -------------- | ------------------------------------------- |
| `refresh`    | `"Refresh"`    | The button for keyboards and screen readers |
| `refreshing` | `"Refreshing"` | Announced when loading starts               |
| `updated`    | `"Updated"`    | Announced when it is done                   |

It takes the props of a `div` too. For your own markup, use [`attachPullToRefresh`](site:cdk/foundations/pull-to-refresh/).

## Accessibility

- The first Tab in the list reaches a "Refresh" button. It is hidden until then and does the same as a pull.
- A live region says "Refreshing", then "Updated". The list has `aria-busy` in between.
- Pulling is hidden. On a page people use with a mouse, show a refresh button too.
- With reduced motion the list jumps to where it ends, and the ring does not turn.
- In Safari and Firefox the first pull on a fresh page loads the code; the next one works. In Chrome the first one works.

## Related Components

- [SwipeActions](/components/swipe-actions/): Actions on the rows.
- [Toast](/components/toast/): "Nothing new", or what went wrong.
- [ListView](/components/list-view/): Rows with selection.
- [Spinner](/components/spinner/): For loading that is not a list.
- [CollapsibleHeader](/components/collapsible-header/): Put `PullToRefresh` around the list below the header, not around the header.
