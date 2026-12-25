---
title: ColorArea
description: ColorArea from @rivetjs/cdk picks two channels of a color (e.g. saturation and brightness) by dragging a thumb or with the arrow keys.
template: guide
status: experimental
related: [components/color-slider, components/color-wheel, components/color-picker, components/color-field]
---

`ColorArea` lets users adjust two channels of a color on a 2D gradient. The thumb (`ColorThumb`) drags with the pointer; each axis is a hidden `<input type="range">`, so arrow keys, Page keys and Home / End work and screen readers announce a "2D slider".

::example{id=color-area-basic}

## Anatomy

```html
<div role="group" class="rv-ColorArea" style="background: …gradients…">
  <div class="rv-ColorThumb" style="left: …; top: …; background-color: …">
    <input type="range" aria-roledescription="2D slider" … />  <!-- x channel -->
    <input type="range" aria-roledescription="2D slider" … />  <!-- y channel -->
  </div>
</div>
```

| Part | |
| --- | --- |
| `ColorArea` | the gradient container (`role="group"`); press anywhere to move the thumb there |
| `ColorThumb` (`@rivetjs/cdk/color-thumb`) | the draggable thumb; holds the two visually hidden range inputs |
| `ColorAreaLine` | optional, with `values`: the line through the thumbs |

## Import

```ts
import { ColorArea } from "@rivetjs/cdk/color-area";
import { ColorThumb } from "@rivetjs/cdk/color-thumb";
```

## Touch

- A swipe up or down that starts on the area scrolls the page and changes nothing (`touch-action: pan-y`).
- A tap moves the thumb when the finger lifts; a sideways pull brings it to the finger, and it follows in every direction from there.
- On the thumb the finger moves it at once, both ways.
- A mouse press acts at once, as upstream.

## Several colors

`values` puts a list of colors on one area: one `ColorThumb` with an `index` for each, and `ColorAreaLine` if a line should connect them. Every thumb has its own inputs and drag, so two fingers can hold two of them; a press takes the closest.

```tsx
import { signal } from "@rivetjs/reactivity";
import { ColorArea, ColorAreaLine } from "@rivetjs/cdk/color-area";
import { ColorThumb } from "@rivetjs/cdk/color-thumb";

const colors = signal<string[]>(["hsb(12, 82%, 100%)", "hsb(268, 62%, 88%)"]);

export default () => (
  <ColorArea aria-label="Stop" values={colors} colorSpace="hsb" xChannel="hue" yChannel="saturation">
    <ColorAreaLine />
    <ColorThumb index={0} />
    <ColorThumb index={1} />
  </ColorArea>
);
```

With `soloIndex` one color stays in play: the other thumbs lie on it with `data-merged` and disabled inputs, and keep their colors.

## Edges and glide

| Custom property | Default | |
| --- | --- | --- |
| `--rv-color-area-inset` | `0px` | How far the middle of the thumb stays from the edges. Half the thumb keeps it inside. Gradient, thumb and pointer all end there, so the color under the thumb is always the one it stands for. Pixels, or any length once registered with `@property`. |
| `--rv-color-area-glide` | `0s` | How long the thumb takes to a press far away. The color changes at once, and the thumb follows the pointer meanwhile. Off with reduced motion. |

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | `string \| Color \| Signal<string \| Color> \| () => string \| Color` | none | Controlled; a Signal is written back. |
| `defaultValue` | `string \| Color` | `"#ffffff"` (upstream default) | Uncontrolled. |
| `colorSpace` | `"rgb" \| "hsl" \| "hsb"` | the value's space | |
| `xChannel`, `yChannel` | `ColorChannel` | the space's 2nd / 3rd channel | e.g. `"saturation"`, `"brightness"`, `"red"`. |
| `values` | `string[] \| Signal<string[]> \| () => string[]` | none | Several colors instead of `value`; a Signal is written back. Whether there is a list is read once. |
| `defaultValues` | `(string \| Color)[]` | none | Uncontrolled list. |
| `soloIndex` | `number` | none | Only this color of the list is in play. |
| `axis` | `"x"` | none | The area is a scale from left to right: the thumb stays at half height and the y channel is never written. |
| `valueText` | `(color: Color, axis: "x" \| "y") => string` | channel and value | What a screen reader says for the color. |
| `isDisabled` | `boolean` | `false` | |
| `xName`, `yName`, `form` | `string` | none | Names of the hidden inputs for form submission. |
| `id`, `slot` | `string` | | |
| `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-details` | `string` | | |
| `class` | `string \| (rp) => string` | `rv-ColorArea` | |
| `render` | `(props, renderProps) => element` | none | Replaces the default `<div>` of `ColorArea`; see [Render](#render). |
| `style` | `object \| (rp) => object` | | Merged over the gradient (`defaultStyle`). |
| `children` | content or `(rp) => content` | | Usually a `<ColorThumb>`. |
| `ref` | `ref()` / callback | | |
| global DOM props | `GlobalDOMAttributes` | | On the root `<div>`. |

### Events

| Event | Type | |
| --- | --- | --- |
| `onChange` | `(color: Color) => void` | on every change (drag, key) |
| `onChangeEnd` | `(color: Color) => void` | when a drag or key press ends |
| `onValuesChange` | `(colors: Color[], index: number) => void` | a color of the list changes |
| `onValuesChangeEnd` | `(colors: Color[], index: number) => void` | the user lets go of a color of the list |

### Render props

| Render prop | Type | Selector |
| --- | --- | --- |
| `isDisabled` | `() => boolean` | `[data-disabled]` |
| `state` | `ColorAreaState` (`@rivetjs/cdk/color`) | |

`ColorThumb` render props: `color()`, `isDragging()` `[data-dragging]`, `isHovered()` `[data-hovered]`, `isFocused()` `[data-focused]`, `isFocusVisible()` `[data-focus-visible]`, `isMerged()` `[data-merged]`, `isDisabled()` `[data-disabled]`.

## Channels, events and disabled

::example{id=color-area-events}

## DOM events and attributes

Global DOM events and attributes land on the root `<div>`; the component owns `onPointerDown` (yours runs after it).

::example{id=color-dom-events}

## Styling

| Selector | When |
| --- | --- |
| `.rv-ColorArea` | root (unless `class` is passed) |
| `.rv-ColorThumb` | thumb |
| `[data-disabled]` | disabled |
| `.rv-ColorThumb[data-dragging]`, `[data-focus-visible]`, `[data-hovered]` | thumb states |

The gradient, thumb position and the hidden inputs' visually-hidden styles are inline styles set by the component; give the area a size and the thumb a look. Tailwind: the first example. Plain CSS:

::example{id=color-area-css}

## Render

`render` replaces the default element with your own (React Aria Components `render`). Supported on `ColorArea` (`<div>`), `ColorThumb` (`<div>`). It receives the part's props (`ref`, `class`, `style`, `data-*` state attributes, handlers, `children`) and the render props as accessors. Spread the props onto the element you return; the `ref` inside the spread attaches.

```tsx
<ColorArea render={(props) => <div {...(props as {})} />}>…</ColorArea>
```

## Accessibility

- Two `<input type="range">` with `aria-roledescription="2D slider"`; `aria-valuetext` names both channel values and the color name.
- Only one input is in the tab order; keys switch the active axis (Left / Right → x, Up / Down → y).

| Key | |
| --- | --- |
| :kbd[ArrowLeft] / :kbd[ArrowRight] | x channel by one step |
| :kbd[ArrowUp] / :kbd[ArrowDown] | y channel by one step |
| :kbd[PageUp] / :kbd[PageDown] | y channel by a page step |
| :kbd[Shift] + arrows | x / y by a page step |
| :kbd[Home] / :kbd[End] | x channel by a page step |

## Resumability

- Server-rendered: gradients, thumb position, hidden inputs and labels are in the HTML; no component code runs until the first interaction.
- Keys and drags work on a resumed page (handlers are resumable free functions over plain signal state; drag state is JSON).
- Pass a two-way `Signal` for `value` and keep **strings** in it (`signal<string | Color>("#3366cc")`): a `Color` instance in a signal is not written into the page, so the browser starts that signal again from its initial value.

## Upstream

| Rivet | Upstream |
| --- | --- |
| `ColorArea`, `ColorAreaContext`, `ColorAreaStateContext` | RAC `ColorArea`, contexts |
| `ColorThumb` | RAC `ColorThumb` |
| `colorAreaProps` + `colorArea*` handlers (`@rivetjs/cdk/color-area/behaviour`) | react-aria `useColorArea`, `useColorAreaGradient` |
| `createColorAreaState` (`@rivetjs/cdk/color`) | react-stately `useColorAreaState` |

Deviations: `className` → `class`; render props are accessors; hook results are attribute bags + free handler functions; on touch the area lets the page scroll and acts on lift (upstream: `touch-action: none`, acts on press); `values`, `soloIndex`, `axis`, `valueText`, `ColorAreaLine`, `--rv-color-area-inset` and `--rv-color-area-glide` are additions.

