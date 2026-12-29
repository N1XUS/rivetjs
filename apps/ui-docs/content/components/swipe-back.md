---
title: SwipeBack
description: "Swipe a page aside to go back, with the progress open for your own parallax."
template: reference
status: experimental
related: [components/swipe-actions, components/sheet, components/drawer, components/carousel]
---

Use it for a page that lies over the one people came from: a message over the inbox, a place over the list of places. The page follows the finger, the one below comes along, and letting go past the middle goes back. The button in the corner does the same.

## Usage

```tsx
import { SwipeBack } from "@rivetjs/ui/swipe-back";
```

::example{id=swipe-back-basic}

## Anatomy

```tsx
import { SwipeBack } from "@rivetjs/ui/swipe-back";

export default () => (
  <SwipeBack class="h-dvh">
    <SwipeBack.Under>The list</SwipeBack.Under>
    <SwipeBack.Page>
      <SwipeBack.Button />
      <SwipeBack.Layer shift="-38%">A picture that trails behind</SwipeBack.Layer>
      The page
    </SwipeBack.Page>
  </SwipeBack>
);
```

Both pages fill the root, so give the root a height. Each page scrolls on its own.

## Examples

### Inner parallax

::example{id=swipe-back-parallax}

`SwipeBack.Layer` moves inside its page while the page moves. Say where it is when the page is gone: `shift` in pixels or in percent of its own width, `grow` for its size, `fade` for its opacity. A negative `shift` trails behind, a positive one runs ahead. Give things further down a longer way and the page seems to have depth.

### The progress

::example{id=swipe-back-header}

The progress is `0` while the page covers all and `1` when it is gone. You get it on every step, under the finger and while the page settles:

- `--swipe-back-progress` on the root, for CSS. Before the first movement it is not set, so give a fallback: `var(--swipe-back-progress, 1)` when the page starts closed.
- `onProgress(progress)`, for anything else.

Use it on `opacity` and `transform` only. For things in the page, `SwipeBack.Layer` is smoother: it runs off the main thread after the finger lets go.

### Where a swipe starts

`startArea` is a share of the width, counted from the side the page came from. The default is half of it, so the other half is free for things that move sideways themselves. A slider, a row with [SwipeActions](/components/swipe-actions/) and a scroller that is not at its start keep their own gesture everywhere.

### Disabled

::example{id=swipe-back-disabled}

### Custom Button

::example{id=swipe-back-custom-button}

`SwipeBack.Button` takes an icon or words, and `render` makes it a link: a plain click takes the way back, a click with Ctrl or Cmd opens the address. `useSwipeBack()` works in every part of your own inside. To keep somebody on the page, call `event.preventDefault()` in `onClick`.

### With the Router

::example{id=swipe-back-router}

Every walk here is a page with its own address, shown at the top. Open the example in a new tab to use the browser's back and forward buttons, reload a walk, or send its link.

SwipeBack knows no router. Three files connect the two:

- **`_layout.tsx`** holds the list and the `SwipeBack`. A layout stays mounted from page to page, so the list keeps its scroll position. The page is open when the address has an `id`: `isOpen={params().id !== undefined}`.
- **`[id].tsx`** is the page: its own loader, title and content.
- **`index.tsx`** is the list alone and renders nothing: the list is in the layout already.

`onBack` goes back in the history and returns a promise that settles when the router shows the list. Until then the page waits outside. Someone who opened a link to a walk has no list in the history, so `navigate` puts it there with `replace`.

The browser's own back button works too: the route changes, and the page leaves with its content. Turn off [view transitions](https://rivetjs.severyn.pro/guides/routing/transitions/) for these links, or the page moves twice.

### Routes that cross

::example{id=swipe-back-stack}

A small music app with two tabs. An album leads to its artists, an artist to their albums, and so on in circles. The same page can be reached by different ways, from either tab, and even lie in one stack twice. Back always means the page you came from.

- **Pages on pages.** The page of a `SwipeBack` holds the next `SwipeBack`: what the page shows goes into its `Under`, the next page into its `Page`. Every page below stays mounted and keeps its scroll position. A `SwipeBack.Button` or `useSwipeBack()` inside `Under` belongs to the `SwipeBack` around it, because that is the page people see it on.
- **A stack for each tab.** `stack.ts` holds both and remembers, for every entry of the browser's history, which tab and which stack it stood for. The browser's back and forward buttons bring exactly that back, from one tab into the other too.
- **Back is not always the history.** After a change of tabs, or for somebody who opened a link to an album, the entry before is not the page below. Then `navigate` puts that page there with `replace`.
- **Quick fingers.** A link pressed on the page below, while the one above is still leaving, starts from the page below: `onBack` is called at that press.

The routes themselves give an address, a title and a 404. The layout draws the pages.

In a browser tab, iOS keeps the outermost pixels for its own swipe back. It goes back in the history as well, so nothing is lost. An app on the home screen does not have it.

## Customization

### Tailwind CSS

::example{id=swipe-back-custom-styles}

### Global CSS

```css
@layer components {
  .swipe-back {
    --swipe-back-dim: var(--color-slate-900);
  }

  .swipe-back[data-swiping] > .swipe-back__page {
    border-start-start-radius: 24px;
  }
}
```

## Decisions

- A slider, a row with actions, a scroller that can still go back, and everything with `touch-action: none` or `pan-y` in the page keep their own gesture. Give your own drag surface that style, or the attribute `data-no-drag`.
- With `isSelectable` a mouse selects text on the page instead of swiping it. Fingers swipe as before.
- A page that stays open after `onBack` comes back. That is the way to refuse.

## Styling Reference

### CSS Classes

- `.swipe-back` - The root. Clips both pages.
- `.swipe-back__under`, `.swipe-back__page` - The two pages. They need an opaque background.
- `.swipe-back__dim` - Darkens the page below.
- `.swipe-back__layer` - Moves inside the page.
- `.swipe-back__button` - The back button: `--plain`, `--overlay`.

### CSS Variables

- `--swipe-back-progress` - `0` to `1`. Set on the root once it has moved.
- `--swipe-back-dim` - Colour over the page below. Default black.

### Data Attributes

- `[data-open]` on the root - The page is shown.
- `[data-swiping]` on the root - From the first movement until it rests.
- `[data-slot]`: `swipe-back`, `swipe-back-under`, `swipe-back-dim`, `swipe-back-page`, `swipe-back-button`, `swipe-back-layer`.

## API Reference

See the [full module API](/api/rivetjs/ui/swipe-back/) for every named export and prop type.

### SwipeBack

| Prop           | Type                                            | Default | Description                                                                                                                                                                       |
| -------------- | ----------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`       | `boolean \| Signal<boolean> \| (() => boolean)` | -       | The page is shown. Left out: always there, only its content changes                                                                                                               |
| `onBack`       | `() => unknown`                                 | -       | The page has left, or something below it is pressed on its way out. Set `isOpen` to false here, or return a promise that settles when you have; a page that stays open comes back |
| `onProgress`   | `(progress: number) => void`                    | -       | Called on every step                                                                                                                                                              |
| `startArea`    | `number`                                        | `0.5`   | Where a swipe may start, as a share of the width                                                                                                                                  |
| `isDisabled`   | `boolean`                                       | `false` | No swiping. The button still works                                                                                                                                                |
| `isSelectable` | `boolean`                                       | `false` | A mouse selects text instead of swiping. It keeps the button                                                                                                                      |

### SwipeBack.Button

| Prop         | Type                   | Default   | Description                        |
| ------------ | ---------------------- | --------- | ---------------------------------- |
| `variant`    | `"plain" \| "overlay"` | `"plain"` | `overlay` for a place on a picture |
| `children`   | `Content`              | chevron   | The icon                           |
| `aria-label` | `string`               | `"Back"`  | Say where to: "Back to all notes"  |
| `onClick`    | `(event) => void`      | -         | First. `preventDefault()` stays    |
| `render`     | `(props) => Content`   | -         | Your own element, such as a link   |

### SwipeBack.Layer

| Prop    | Type     | Default | Description                                                |
| ------- | -------- | ------- | ---------------------------------------------------------- |
| `shift` | `string` | `"0px"` | Its way by the time the page is gone: `"-38%"` or `"24px"` |
| `grow`  | `number` | `1`     | Its size by then                                           |
| `fade`  | `number` | `1`     | Its opacity by then                                        |

### useSwipeBack

| Member     | Type      | Description                                               |
| ---------- | --------- | --------------------------------------------------------- |
| `isOpen()` | `boolean` | What you say in `isOpen`. `true` when it is left out      |
| `back()`   | `void`    | What the back button does: the page leaves, then `onBack` |

`Under` and `Page` take the props of a `div`. For your own markup, use [`attachSwipeBack`](site:cdk/foundations/swipe-back/).

## Accessibility

- Always show a back button. The swipe is hidden, and not everyone can make it.
- The page that is covered, or gone, is `inert`: Tab and screen readers do not reach it.
- Opening moves focus to the back button; going back returns it to what opened the page.
- Give the page a name: `role="region"` and `aria-label`.
- A cancelled touch brings the page back.
- With reduced motion the page appears and goes at once. It still follows a finger.
- Right to left: pages come from the left and leave to the left.

## Related Components

- [SwipeActions](/components/swipe-actions/): Rows of the list below.
- [Carousel](/components/carousel/): Pictures in the page. Set `startArea={0.1}` when it fills the width.
- [Sheet](/components/sheet/): For something that comes from below and closes downwards.
- [Drawer](/components/drawer/): From a side, over the whole app.
