---
title: SceneButton
description: "One press for several devices, with a dot for each one that has answered."
template: reference
status: experimental
related: [components/home-plan, components/light-pad, components/cell-slider, components/toggle-button]
---

Use it for a press that sets several slow things: "Good night" for the lamps, the blinds and the door. The dots say how far it is and who did not answer. For one device, use a [Switch](/components/switch/). For a choice that is only on the page, use [ToggleButton](/components/toggle-button/).

## Usage

```tsx
import { SceneButton } from "@rivetjs/ui/scene-button";
```

::example{id=scene-button-basic}

`createDevice`, `createScenes` and `sceneStep` are described in [Device](site:cdk/foundations/device/).

## Anatomy

```tsx
<SceneButton.Group aria-label="Scenes">
  <SceneButton scene={set.scenes.night}>
    {() => (
      <>
        <SceneButton.Icon />
        <SceneButton.Label />
        <SceneButton.Dots />
      </>
    )}
  </SceneButton>
</SceneButton.Group>
<SceneButton.Status scenes={set}>All devices are online</SceneButton.Status>
```

Without a function as child the button draws these three. Plain children are the name on it.

## Examples

### States

::example{id=scene-button-states}

### Disabled

::example{id=scene-button-disabled}

### Your Own State

::example{id=scene-button-own-state}

Without `scene` the button shows what you give it: `isOn` and `steps`.

### Languages

::example{id=scene-button-languages}

### Custom Status

::example{id=scene-button-custom-status}

### Custom Layout

::example{id=scene-button-custom-layout}

### One Does Not Answer

::example{id=scene-button-unanswered}

Its dot stays empty and the line below names it. "Try again" asks only that one.

## Customization

### Tailwind CSS

::example{id=scene-button-custom-styles}

### Global CSS

```css
@layer components {
  .scene-button {
    min-height: 104px;
    border-radius: 24px;
  }

  .scene-button__dot {
    width: 6px;
    height: 6px;
  }
}
```

## Decisions

- A scene is a state, not a command. The button is marked while the home looks like the scene, also when somebody set it up by hand, and loses its mark as soon as a device is changed.
- Devices are asked one after another, 95 ms apart, so a person sees what changes.
- A device that did not answer does not take the mark away. The rest of the scene is there.
- Another scene stops the one that is running: devices that were not asked yet are left alone.

## Styling Reference

### CSS Classes

- `.scene-button` - The button.
- `.scene-button__icon`, `.scene-button__label` - Icon and name.
- `.scene-button__dots`, `.scene-button__dot` - A dot for every device.
- `.scene-button-group` - The row, three in it.
- `.scene-button__status`, `.scene-button__retry` - The line below and its button.

### Data Attributes

- `[aria-pressed="true"]` - The home looks like the scene, or it is running.
- `[data-state="rest" | "asked" | "done" | "unanswered"]` - On a dot.
- `[data-unanswered="true"]` - On the line, when a device did not answer.
- `[data-slot]`: `scene-button`, `scene-button-icon`, `scene-button-label`, `scene-button-dots`, `scene-button-group`, `scene-button-status`, `scene-button-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/scene-button/) for every named export and prop type.

### SceneButton

| Prop         | Type                                         | Default           | Description                                           |
| ------------ | -------------------------------------------- | ----------------- | ----------------------------------------------------- |
| `scene`      | `Scene`                                      | -                 | A scene of `createScenes`. A press starts it          |
| `icon`       | `Content`                                    | -                 | Above the name                                        |
| `children`   | `Content \| (scene) => …`                    | name of the scene | Name on the button. A function draws everything in it |
| `isOn`       | `boolean \| () => boolean`                   | -                 | Without `scene`: the home looks like it               |
| `steps`      | `SceneStepState[] \| () => SceneStepState[]` | -                 | Without `scene`: a dot for every device               |
| `onPress`    | `() => void`                                 | -                 | After a press. With `scene` it has been started       |
| `isDisabled` | `boolean`                                    | `false`           | Cannot be pressed                                     |

The other props go to the [Button](site:cdk/components/button/) under it.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element.

| Part                      | `children`                                                     | Default                |
| ------------------------- | -------------------------------------------------------------- | ---------------------- |
| `SceneButton.Group`       | The buttons                                                    | -                      |
| `SceneButton.Icon`        | `Content`, or a function of the state                          | The `icon`             |
| `SceneButton.Label`       | `Content`, or a function of the state                          | The name               |
| `SceneButton.Dots`        | `Content`, or a function of the state                          | A dot for every device |
| `SceneButton.RetryButton` | `Content`. In a `Status`, there only while a device is missing | "Try again"            |

### useSceneButton

For a component of yours in the button. A function as child gets the same, and `defaultChildren()`.

| State         | Type               | Description                                     |
| ------------- | ------------------ | ----------------------------------------------- |
| `isOn()`      | `boolean`          | The home looks like the scene, or it is running |
| `isRunning()` | `boolean`          | Some device has not answered yet                |
| `steps()`     | `SceneStepState[]` | What each device does                           |
| `done()`      | `number`           | How many devices answered                       |

### SceneButton.Status

| Prop       | Type                         | Default | Description                                                       |
| ---------- | ---------------------------- | ------- | ----------------------------------------------------------------- |
| `scenes`   | `SceneSet`                   | -       | What `createScenes` returned                                      |
| `children` | `string \| (status) => …`    | -       | While no scene has been started. A function draws the line itself |
| `labels`   | `Partial<SceneButtonLabels>` | English | Words in another language                                         |

The function gets `text()`, `scene()`, `unanswered()`, `retry()` and `defaultChildren()`. `text()` is empty until a scene was started. The spoken line stays.

### SceneButtonLabels

| Label                        | Default                                                 |
| ---------------------------- | ------------------------------------------------------- |
| `running(name, done, total)` | "Movie night: 2 of 4"                                   |
| `on(name)`                   | "Movie night is on"                                     |
| `unanswered(names)`          | "Reading lamp didn’t answer", "2 devices didn’t answer" |
| `changed`                    | "Changed by hand"                                       |
| `retry`                      | "Try again"                                             |

## Accessibility

- The button has `aria-pressed`. The dots are hidden from screen readers: the line below says the same in words.
- The line is a `role="status"`. It says that a scene is on, who did not answer and that something was changed by hand. The counting in between is only seen.
- Give the group a name with `aria-label`.
- With reduced motion all devices are asked at once and words change without movement.

## Related Components

- [ToggleButton](/components/toggle-button/): On or off, only on the page.
- [HomePlan](/components/home-plan/): The devices in their rooms, and what the scene does to them.
- [CellSlider](/components/cell-slider/): One of the devices, by hand.
- [DoorLock](/components/door-lock/): "Good night" with the front door.
- [LightPad](/components/light-pad/): One lamp in detail.
