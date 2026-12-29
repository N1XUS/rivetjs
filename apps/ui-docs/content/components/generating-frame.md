---
title: GeneratingFrame
description: "A placeholder for generated media that shows progress and dissolves into the finished content."
template: reference
status: experimental
related: [components/skeleton, components/progress-bar, components/approval-card, components/border-beam, components/wave-transition]
---

Use it while an image, a video or a chart is being made and the wait is long enough to watch, a few seconds or more. The box has its final size from the start. For content that only has to load, use a [Skeleton](/components/skeleton/).

## Usage

```tsx
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
```

::example{id=generating-frame-basic}

The colours run faster and get stronger as the work goes on. Move the pointer over the field: it warms up and bends.

## Anatomy

The finished content is the child. It may be there from the start or arrive together with `isDone`.

```tsx
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";

export default (props: { progress: number; src?: string }) => (
  <GeneratingFrame isDone={props.src !== undefined} progress={props.progress}>
    {props.src ? <img src={props.src} alt="Quiet waves at dusk" /> : null}
  </GeneratingFrame>
);
```

An `img`, `video` or `canvas` fills the box. Set `ratio` to the shape of the result, for example `16 / 9` or `1`.

## Examples

### Several drafts

Use one frame per result when they finish one after another. Every box keeps its place.

::example{id=generating-frame-drafts}

### Error and retry

Set `status="error"` when the work stops. The field calms down and stands still, `errorLabel` says what happened and `retry` holds the way on.

::example{id=generating-frame-error}

### Looks and colours

Leave `progress` out while you do not know it: the status then has no percentage. `label` takes a text, which gets the percentage after it, or a function that returns the whole text.

::example{id=generating-frame-looks}

### Custom chip

`chip` draws what stands in the corner; `null` leaves it out. `defaultChildren()` holds our text and the progressbar.

::example{id=generating-frame-custom-chip}

### Keep or try again

In a [Card](/components/card/) with the question below the picture. The question comes when the picture is ready. A second try brings the field back over the old picture; replace the picture while it is covered.

::example{id=generating-frame-actions}

## Customization

### Tailwind CSS

::example{id=generating-frame-custom-styles}

### Global CSS

```css
@layer components {
  .generating-frame {
    --generating-frame-radius: 4px;
  }

  .generating-frame__chip {
    @apply rounded-sm;
  }
}
```

The variables are set on the root, so give them to `.generating-frame` itself, not to a parent.

## Performance

- A finished frame and a stopped one schedule nothing.
- Nothing is drawn while the frame is off screen or the tab is hidden.
- Dots and pixels draw at most 30 times a second. Very large frames use larger cells instead of more of them.
- A frame that is finished in the server's HTML loads no drawing code.

## Styling Reference

### CSS Classes

- `.generating-frame` - The box: ratio, radius, background.
- `.generating-frame__content` - Holds the finished content.
- `.generating-frame__field` - Host of the drawing.
- `.generating-frame__chip` - The status text on the bottom edge.
- `.generating-frame__progress` - The progressbar inside the chip.
- `.generating-frame__error`, `.generating-frame__error-icon`, `.generating-frame__error-label` - The error line, an icon of yours and its text.

### Data Attributes

- `[data-state]` - `generating`, `done` or `error`.
- `[data-revealed]` - The content shows, at least in part.
- `.generating-frame__field[data-look]` - The look being drawn (`custom` for a function).

### CSS Variables

| Variable                     | Default               | Description                |
| ---------------------------- | --------------------- | -------------------------- |
| `--generating-frame-radius`  | `16px`                | Corner radius of the box   |
| `--generating-frame-surface` | `--surface-secondary` | Background under the field |

## API Reference

See the [full module API](/api/rivetjs/ui/generating-frame/) for every named export.

### GeneratingFrame

Also takes `div` attributes, `class` and `style`.

| Prop         | Type                                                                | Default               | Description                                                   |
| ------------ | ------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------- |
| `progress`   | `number`                                                            | -                     | 0 to 100. Leave it out while it is not known                  |
| `isDone`     | `boolean`                                                           | `false`               | Dissolves the field into the children; `false` brings it back |
| `status`     | `"active" \| "error"`                                               | `"active"`            | `"error"` stops the field and shows `errorLabel` and `retry`  |
| `label`      | `string \| (progress?: number) => string`                           | `"Drawing"`           | What is happening                                             |
| `doneLabel`  | `string`                                                            | `"Done"`              | Shown for a moment and announced when the result is ready     |
| `chip`       | `null \| (state) => Content`                                        | text and progress     | Draws the inside of the chip, `null` for none                 |
| `errorIcon`  | `Content \| null`                                                   | an alert              | Before the error text, `null` for none                        |
| `errorLabel` | `Content`                                                           | `"This did not work"` | Shown and announced on an error                               |
| `retry`      | `Content`                                                           | -                     | Next to the error text, usually a small Button                |
| `ratio`      | `number`                                                            | `1.6`                 | Width divided by height                                       |
| `look`       | `"dither" \| "pixel" \| "glow" \| function`                         | `"dither"`            | How the field is drawn                                        |
| `palette`    | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"`          | Named palette or CSS colours in order                         |

| State of `chip`     | Type                  | Description                                 |
| ------------------- | --------------------- | ------------------------------------------- |
| `progress()`        | `number \| undefined` | 0 to 100, `undefined` while it is not known |
| `isDone()`          | `boolean`             | The result is ready                         |
| `defaultChildren()` | `Content`             | Our text with the progressbar               |

## Accessibility

- A `chip` without `defaultChildren()` has no progressbar: say in text how far it is.
- The status is a `progressbar`, named by `label`. Its value is read on request and not on every step.
- "Done" and the error text are announced once, when they happen.
- The content is `inert` until it is ready. Describe the result in its `alt` text; the field itself is hidden from screen readers.
- With reduced motion the field is a still picture that changes with the progress, and the content fades in within 200 ms.
- The moving field stands for work in progress. End it: set `isDone` or `status="error"` when the work stops, also after a timeout.

## Related Components

- [Skeleton](/components/skeleton/): Content that only has to load.
- [ProgressBar](/components/progress-bar/): Progress without a picture.
- [ApprovalCard](/components/approval-card/): Asks before the work starts.
- [BorderBeam](/components/border-beam/): Work on something that is already there.
