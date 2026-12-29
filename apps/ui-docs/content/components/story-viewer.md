---
title: StoryViewer
description: "Stories that open out of a face, go on by themselves and go back into it."
template: reference
status: experimental
related: [components/lightbox, components/carousel, components/avatar]
---

Short full screen pictures or pages, one after another, person after person. Good for news from friends, steps of a recipe or what is new in an app. For pictures somebody looks at in their own time, use [Lightbox](/components/lightbox/). For the behavior in your own markup, use [`attachStoryViewer`](site:cdk/foundations/story-viewer/).

## Usage

```tsx
import { StoryViewer } from "@rivetjs/ui/story-viewer";
```

::example{id=story-viewer-friends}

## Anatomy

```tsx
import { StoryViewer } from "@rivetjs/ui/story-viewer";

export default () => (
  <StoryViewer
    stories={stories}
    renderPage={() => (
      <>
        <StoryViewer.Header>
          <StoryViewer.Bars />
          <StoryViewer.Who />
        </StoryViewer.Header>
        <StoryViewer.Footer>
          <StoryViewer.Caption />
        </StoryViewer.Footer>
      </>
    )}
    renderControls={() => (
      <StoryViewer.Controls>
        <StoryViewer.Pause />
        <StoryViewer.Close />
      </StoryViewer.Controls>
    )}
  >
    <StoryViewer.Trigger story="mia">
      <StoryViewer.Face />
    </StoryViewer.Trigger>
  </StoryViewer>
);
```

Only `stories` is needed. Without `children` all faces stand in a row, without `renderPage` there are the bars, the name and the caption, without `renderControls` Pause and Close. A part without children draws its own.

| Field of a story | Type          | Description                                                                          |
| ---------------- | ------------- | ------------------------------------------------------------------------------------ |
| `id`             | `string`      | -                                                                                    |
| `name`           | `string`      | Whose it is                                                                          |
| `image`          | `string`      | Their face. Without one the first letter of the name stands there                    |
| `items`          | `StoryItem[]` | `{ src, alt, text, duration }`. `duration` is `4200` ms, a video is as long as it is |
| `isSeen`         | `boolean`     | It was seen before: a thin grey ring                                                 |

## Examples

### Custom Items

::example{id=story-viewer-recipe}

`renderItem` draws an item. It gets the item as a function, so what you draw stays while its data changes.

### Poll

::example{id=story-viewer-poll}

### Reply

::example{id=story-viewer-reply}

### Custom Header

::example{id=story-viewer-custom-header}

### Custom Trigger

::example{id=story-viewer-custom-trigger}

### Controlled

::example{id=story-viewer-controlled}

`openStory` also opens a story that has no face on the page. It then comes out of the middle.

### Other Languages

::example{id=story-viewer-languages}

### Faces in a List

::example{id=story-viewer-places}

`isSeen` starts a face grey, `onSeen` is where you store it.

## Customization

### Tailwind CSS

::example{id=story-viewer-custom-styles}

### Global CSS

```css
@layer components {
  .story-viewer__face {
    box-shadow: inset 0 0 0 3px var(--color-orange-500);
  }

  .story-viewer__caption {
    @apply text-center text-lg;
  }
}
```

## Decisions

- Press the right side for the next picture, the left side for the one before. Rest a finger and it waits, with nothing over the picture. Swipe sideways for the next person, pull down to put it back.
- The clock waits while a picture loads, while a finger is down, while somebody types and in a hidden tab. With `renderItem` it waits for the first `img` or `video` in the item.
- A tap beside a field only takes the focus out of it. The next tap goes on.
- Links, buttons and fields in your content keep their press. Everywhere else the press belongs to the gestures. For your own drag surface, add `data-no-drag`.
- `stories` may change while one is open: votes, texts and new items show at once. Who comes after whom stays as it was when it opened, and somebody new is there the next time.
- `openStory` and `onOpenChange` follow the person in sight, not only opening and closing.
- After the last picture of the last person it closes.
- On a wide window the story is a tall frame in the middle.

## Styling Reference

### CSS Classes

- `.story-viewer` - The faces.
- `.story-viewer__trigger`, `.story-viewer__face`, `.story-viewer__name` - One of them.
- `.story-viewer__layer`, `.story-viewer__veil`, `.story-viewer__mover`, `.story-viewer__frame` - Above the page.
- `.story-viewer__pages`, `.story-viewer__page`, `.story-viewer__picture`, `.story-viewer__spinner` - People and their pictures.
- `.story-viewer__top`, `.story-viewer__bars`, `.story-viewer__bar`, `.story-viewer__fill`, `.story-viewer__who`, `.story-viewer__avatar` - Bars and name.
- `.story-viewer__caption`, `.story-viewer__footer` - The text, and the bottom of a page with more than that.
- `.story-viewer__controls`, `.story-viewer__button` - Pause and close.

### Data Attributes

- `[data-seen]` - On a trigger.
- `[data-held]` - On the frame while a finger rests on it.
- `[data-loading]` - On a page whose picture is not there yet.
- `[data-current]` - On the picture and the bar whose turn it is; `[data-done]` on the bars before.
- `[data-slot]`: `story-viewer`, `story-viewer-trigger`, `story-viewer-layer`, `story-viewer-frame`, `story-viewer-header`, `story-viewer-bars`, `story-viewer-who`, `story-viewer-caption`, `story-viewer-footer`, `story-viewer-controls`, `story-viewer-pause`, `story-viewer-close`.

## API Reference

See the [full module API](/api/rivetjs/ui/story-viewer/) for every named export and prop type.

### StoryViewer

| Prop             | Type                                                | Default            | Description                                           |
| ---------------- | --------------------------------------------------- | ------------------ | ----------------------------------------------------- |
| `stories`        | `Story[]`                                           | -                  | The people and their items. Required                  |
| `children`       | `Content`                                           | all faces in a row | Your own layout with triggers                         |
| `openStory`      | `string \| undefined`, a signal or a function of it | -                  | The id of the open story. A signal is written too     |
| `onOpenChange`   | `(id: string \| undefined) => void`                 | -                  | Another story is in sight, `undefined` when it closes |
| `onSeen`         | `(id: string) => void`                              | -                  | A story was left, by going on or by closing           |
| `renderItem`     | `(item: () => T, state: StoryPageState) => Content` | the picture        | Draws an item                                         |
| `renderPage`     | `(state: StoryPageState) => Content`                | header and caption | What lies over the pictures of one person             |
| `renderControls` | `(state: StoryViewerState) => Content`              | pause and close    | What stands still while people change                 |
| `labels`         | `Partial<StoryViewerLabels>`                        | English            | Every word of it                                      |
| `frameClass`     | `string`                                            | -                  | Classes of the frame above the page                   |
| `class`          | `string`                                            | -                  | Classes of the row of faces                           |

Also takes `div` props.

### StoryViewer.Trigger

| Prop       | Type                            | Default       | Description                                                                              |
| ---------- | ------------------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| `story`    | `string`                        | -             | The `id` of the story. Required                                                          |
| `children` | `Content \| (state) => Content` | face and name | What is pressed. The function gets `story()`, `isSeen()` and ours as `defaultChildren()` |

Also takes `button` props. An `onClick` that calls `preventDefault()` keeps it closed. The viewer opens out of the `StoryViewer.Face` in it, or out of an element with `data-story-face`.

### Parts

| Part                                     | Children                                          | Without children             |
| ---------------------------------------- | ------------------------------------------------- | ---------------------------- |
| `StoryViewer.Face`                       | A picture, an `Avatar`                            | `image`, or the first letter |
| `StoryViewer.Header`                     | `Content`                                         | `Bars` and `Who`             |
| `StoryViewer.Bars`                       | -                                                 | One bar for each item        |
| `StoryViewer.Who`                        | `Content`, or a function with `defaultChildren()` | Face and name                |
| `StoryViewer.Caption`                    | `Content`, or a function of the state             | The `text` of the item       |
| `StoryViewer.Footer`                     | `Content`                                         | Nothing                      |
| `StoryViewer.Controls`                   | `Content`                                         | `Pause` and `Close`          |
| `StoryViewer.Pause`, `StoryViewer.Close` | An icon, or a function of the state               | Our icons                    |

`Pause` and `Close` take the props of a [cdk Button](site:cdk/components/button/), the others those of their element.

### State

`renderPage`, `renderItem`, `renderControls` and function children get it, and any component inside of `StoryViewer` with `useStoryViewer()`.

| Member                            | Type                     | Description                                                 |
| --------------------------------- | ------------------------ | ----------------------------------------------------------- |
| `isOpen()`, `isPaused()`          | `boolean`                | -                                                           |
| `story()`                         | `Story \| undefined`     | Whose turn it is; in a page, the one of that page           |
| `item()`                          | `StoryItem \| undefined` | The item on show; in `renderItem`, that item                |
| `index()`, `count()`              | `number`                 | Which item, from `0`, and how many there are                |
| `isCurrent()`                     | `boolean`                | Only in a page: it is in sight. The next one is drawn ahead |
| `next()`, `previous()`, `close()` | -                        | As the presses do                                           |
| `open(id)`                        | -                        | Opens this story, or goes to it                             |
| `setPaused(isPaused)`             | -                        | Stops the clock or lets it run                              |

### Labels

| Label   | Default                   | Where                           |
| ------- | ------------------------- | ------------------------------- |
| `story` | `(name) => "Mia's story"` | Name of a face and the viewer   |
| `pause` | `"Pause"`                 | The button while the clock runs |
| `play`  | `"Go on"`                 | The button while it stands      |
| `close` | `"Close"`                 | -                               |

## Accessibility

- The viewer is a dialog. Arrow keys go on and back, Space stops, Escape closes (in a field the arrow keys and Space belong to the field), and the focus goes back to the face.
- The Pause button is always there (WCAG 2.2.2). With reduced motion nothing goes on by itself.
- The picture whose turn it is is said by its `alt` or `text`.
- The name of a trigger is `labels.story`, also with your own content in it. If the content says more, give the trigger an `aria-label`.
- Everything a swipe does, a press on a side or a button does too.

## Related Components

- [Lightbox](/components/lightbox/): Pictures without a clock.
- [Carousel](/components/carousel/): Slides on the page.
- [Avatar](/components/avatar/): A face.
