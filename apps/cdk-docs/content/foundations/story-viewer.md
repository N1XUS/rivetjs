---
title: Story viewer
description: "Full screen pages that open out of the element that was pressed, with a clock and swipes."
template: guide
status: experimental
related: [foundations/gestures]
---

`attachStoryViewer` runs the clock, the gestures and the way out of a face for stories in your own markup. For a finished one, use [`StoryViewer`](https://ui.rivetjs.severyn.pro/components/story-viewer/) from `@rivetjs/ui`.

## Markup

```html
<div data-story-viewer class="layer">
  <div data-story-veil></div>
  <div data-story-mover>
    <div data-story-frame role="dialog" aria-modal="true" aria-label="Mia's story" tabindex="-1">
      <div data-story-pages>
        <!-- One for the person in sight, two while one gives way to the next. -->
        <div data-story-page="0">
          <div data-story-picture data-current><img src="/dunes.webp" alt="Dunes" /></div>
          <div data-story-labels><i data-story-bar data-current></i><i data-story-bar></i></div>
        </div>
      </div>
      <div data-story-labels><button type="button">Close</button></div>
    </div>
  </div>
</div>
```

- `[data-story-page]` holds the index of its person. All pages fill the frame; the controller moves them.
- `[data-story-bar]`: one for each picture. The controller fills the one with `data-current` with `transform: scaleX()`. Without bars the time runs all the same.
- `[data-story-labels]` is what fades while a finger rests (`data-held` on the frame). One inside of another fades with it.
- Links, buttons and fields anywhere in the frame keep their presses. For your own drag surface, add `data-no-drag`.
- `[data-story-face]` inside of what `faceOf` returns is the round part the frame is cut out of.

## Attach

You render, the controller says what. `place` is `{ story, item }`.

```ts
import { attachStoryViewer } from "@rivetjs/cdk/story-viewer";

const viewer = attachStoryViewer(layer, {
  storyCount: people.length,
  itemCount: (story) => people[story].pictures.length,
  faceOf: (story) => document.querySelector(`#face-${story}`),
  onMove: ({ story, item }) => render([{ story, item }]),
  onNeighbour: (story) => render(story === undefined ? [viewer.place] : [viewer.place, { story, item: 0 }]),
  onClosed: () => {
    viewer.destroy();
    layer.remove();
  },
});
viewer.open(0);
```

## Options

| Option                     | Default | Behavior                                                                          |
| -------------------------- | ------- | --------------------------------------------------------------------------------- |
| `storyCount`               | -       | How many people.                                                                  |
| `itemCount(story)`         | -       | How many pictures one of them has.                                                |
| `faceOf(story)`            | -       | The element to open from and to go back into.                                     |
| `onMove(place)`            | -       | Another picture. Render it before the next frame.                                 |
| `onNeighbour(story)`       | -       | The page of this person is needed too, or none (`undefined`).                     |
| `durationOf(place)`        | `4200`  | How long a picture stays, in ms. A video without a number stays as long as it is. |
| `onSeen(story)`            | -       | A person was left, by going on or by closing.                                     |
| `onPausedChange(isPaused)` | -       | Stopped or started with `setPaused` or the space key.                             |
| `onClose()`, `onClosed()`  | -       | It begins to close; it has closed, take it off the page.                          |

## Controller

| Member                        | Behavior                                                                                                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `place`, `isOpen`, `isPaused` | Where it is.                                                                                                                                    |
| `open(story)`                 | Opens out of the face, or out of the middle without one. While it closes it turns around, while another person is in sight it goes to this one. |
| `close()`                     | Goes back into the face of the person in sight.                                                                                                 |
| `step(1)`, `step(-1)`         | The next picture or the one before; past the ends the next person.                                                                              |
| `setPaused(isPaused)`         | Stops or starts the clock.                                                                                                                      |
| `cancel()`, `destroy()`       | Lets go of a finger; removes listeners and styles.                                                                                              |

## The clock

It waits while a picture loads, while a finger is down, while a field in the frame has the focus, while the frame moves, while the tab is hidden and while it is paused. With reduced motion it does not run at all: people go on by themselves.

## Accessibility

- Arrow keys go on and back in the direction the page is read, Space stops, Escape closes.
- Everything outside of the layer is inert while it is open, and the focus goes back to the face. Without a face it goes back to what had it.
- In a field the arrow keys and Space belong to the field. A tap beside it only takes the focus out of it.
- Render a button that calls `setPaused`: pages that change by themselves need one (WCAG 2.2.2).
