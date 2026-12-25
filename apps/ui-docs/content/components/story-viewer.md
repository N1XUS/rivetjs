---
title: StoryViewer
description: "Stories that open out of a face, go on by themselves and go back into it."
template: reference
status: experimental
related: [components/lightbox, components/carousel, components/avatar]
---

Short full screen pictures or pages, one after another, person after person. Good for news from friends, steps of a recipe or what is new in an app. For pictures somebody looks at in their own time, use [Lightbox](/components/lightbox/).

## Usage

::example{id=story-viewer-friends}

## Anatomy

```tsx
import { StoryViewer } from "@rivetjs/ui/story-viewer";

const STORIES = [{ id: "mia", name: "Mia", image: "/mia.webp", items: [{ src: "/dunes.webp", text: "Sand in every shoe" }] }];

export default () => <StoryViewer stories={STORIES} />;
```

## Examples

### Your own pages

::example{id=story-viewer-recipe}

`renderItem` draws an item: a poll, a card, a video. Any element with `data-story-face` in a trigger is where the story comes out of.

### Faces in a list

::example{id=story-viewer-places}

Put a `StoryViewer.Trigger` wherever the face is. `isSeen` starts it grey, `onSeen` is where you store it.

## Decisions

- Press the right side for the next picture, the left side for the one before. Rest a finger and it waits, with nothing over the picture. Swipe sideways for the next person, pull down to put it back.
- The clock waits while a picture loads, while a finger is down and in a hidden tab. A video stays as long as it is.
- After the last picture of the last person it closes.
- What is on a page cannot be pressed: all of it belongs to the gestures.
- On a wide window the story is a tall frame in the middle.

## With other components

- [Avatar](/components/avatar/): For a face without a story.
- [Carousel](/components/carousel/): Pictures that stay on the page and wait.

## Styling Reference

### CSS Classes

- `.story-viewer` - The faces.
- `.story-viewer__trigger`, `.story-viewer__face`, `.story-viewer__name` - One of them.
- `.story-viewer__layer`, `.story-viewer__veil`, `.story-viewer__mover`, `.story-viewer__frame` - Above the page.
- `.story-viewer__pages`, `.story-viewer__page`, `.story-viewer__picture`, `.story-viewer__spinner` - People and their pictures.
- `.story-viewer__top`, `.story-viewer__bars`, `.story-viewer__bar`, `.story-viewer__fill`, `.story-viewer__who`, `.story-viewer__avatar` - Bars and name.
- `.story-viewer__controls`, `.story-viewer__button`, `.story-viewer__caption` - Pause, close and the text.

### Data Attributes

- `[data-seen]` - On a trigger.
- `[data-held]` - On the frame while a finger rests on it.
- `[data-loading]` - On a page whose picture is not there yet.
- `[data-current]` - On the picture and the bar whose turn it is; `[data-done]` on the bars before.
- `[data-slot]`: `story-viewer`, `story-viewer-trigger`, `story-viewer-layer`, `story-viewer-frame`, `story-viewer-caption`, `story-viewer-pause`, `story-viewer-close`.

## API Reference

See the [full module API](/api/rivetjs/ui/story-viewer/) for every named export and prop type.

### StoryViewer

| Prop           | Type                                 | Default              | Description                                                       |
| -------------- | ------------------------------------ | -------------------- | ----------------------------------------------------------------- |
| `stories`      | `Story[]`                            | -                    | `{ id, name, image, items, isSeen? }` for each person             |
| `children`     | `Content`                            | all faces in a row   | Your own layout with triggers                                     |
| `renderItem`   | `(item, { isCurrent, isPaused }) => Content` | the picture  | Draws an item                                                     |
| `onSeen`       | `(id: string) => void`               | -                    | A story was left, by going on or by closing                       |
| `onOpenChange` | `(id: string \| undefined) => void`  | -                    | The story that opened, `undefined` when it closes                 |
| `storyLabel`   | `(name: string) => string`           | `"Mia's story"`      | Name of a face and of the viewer                                  |
| `pauseLabel`   | `string`                             | `"Pause"`            | -                                                                 |
| `playLabel`    | `string`                             | `"Go on"`            | -                                                                 |
| `closeLabel`   | `string`                             | `"Close"`            | -                                                                 |

An item is `{ src, alt, text, duration }`. `duration` is 4200 ms by default; give a page with more to read more time.

### StoryViewer.Trigger

| Prop       | Type      | Default           | Description               |
| ---------- | --------- | ----------------- | ------------------------- |
| `story`    | `string`  | -                 | The `id` of the story     |
| `children` | `Content` | face and name     | What is pressed           |

It takes `button` attributes.

For your own markup, use [`attachStoryViewer`](https://cdk.rivetjs.severyn.pro/foundations/story-viewer/).

## Accessibility

- The viewer is a dialog. Arrow keys go on and back, Space stops, Escape closes, and the focus goes back to the face.
- The Pause button is always there (WCAG 2.2.2). With reduced motion nothing goes on by itself.
- The picture whose turn it is is said by its `alt` or `text`.
- Everything a swipe does, a press on a side or a button does too.

## Related Components

- [Lightbox](/components/lightbox/): Pictures without a clock.
- [Carousel](/components/carousel/): Slides on the page.
- [Avatar](/components/avatar/): A face.
