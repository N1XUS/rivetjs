---
title: SceneButton
description: "One press for several devices, with a dot for each one that has answered."
template: reference
status: experimental
related: [components/home-plan, components/light-pad, components/cell-slider, components/toggle-button]
---

Use it for a press that sets several slow things: "Good night" for the lamps, the blinds and the door. The dots say how far it is and who did not answer. For one device, use a [Switch](/components/switch/). For a choice that is only on the page, use [ToggleButton](/components/toggle-button/).

## Usage

::example{id=scene-button-basic}

## Anatomy

```tsx
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { SceneButton } from "@rivetjs/ui/scene-button";

export default () => {
  const lamp = createDevice({ value: 1, send: async (value) => void (await fetch("/lamp", { method: "POST", body: String(value) })) });
  const set = createScenes({ night: { name: "Good night", steps: [sceneStep("Lamp", lamp, 0)] } });
  return (
    <>
      <SceneButton.Group aria-label="Scenes">
        <SceneButton scene={set.scenes.night} />
      </SceneButton.Group>
      <SceneButton.Status scenes={set}>All devices are online</SceneButton.Status>
    </>
  );
};
```

## Examples

### One does not answer

::example{id=scene-button-unanswered}

Its dot stays empty and the line below names it. "Try again" asks only that one.

### With a state of your own

::example{id=scene-button-own-state}

Without `scene` the button shows what you give it: `isOn` and `steps`.

## Decisions

- A scene is a state, not a command. The button is marked while the home looks like the scene, also when somebody set it up by hand, and loses its mark as soon as a device is changed.
- Devices are asked one after another, 95 ms apart, so a person sees what changes.
- A device that did not answer does not take the mark away. The rest of the scene is there.
- Another scene stops the one that is running: devices that were not asked yet are left alone.

## With other components

- [HomePlan](/components/home-plan/): Shows what the scene does.
- [CellSlider](/components/cell-slider/): One of the devices, by hand.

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
| `children`   | `Content`                                    | name of the scene | Name on the button                                    |
| `isOn`       | `boolean \| () => boolean`                   | -                 | Without `scene`: the home looks like it               |
| `steps`      | `SceneStepState[] \| () => SceneStepState[]` | -                 | Without `scene`: a dot for every device               |
| `onPress`    | `() => void`                                 | -                 | After a press. With `scene` it has been started       |
| `isDisabled` | `boolean`                                    | `false`           | Cannot be pressed                                     |

### SceneButton.Status

| Prop       | Type                         | Default | Description                                        |
| ---------- | ---------------------------- | ------- | -------------------------------------------------- |
| `scenes`   | `SceneSet`                   | -       | What `createScenes` returned                       |
| `children` | `string`                     | -       | While no scene has been started                    |
| `labels`   | `Partial<SceneButtonLabels>` | English | Words in another language                          |

`createDevice`, `createScenes` and `sceneStep` are described in [Device](https://cdk.rivetjs.severyn.pro/foundations/device/).

## Accessibility

- The button has `aria-pressed`. The dots are hidden from screen readers: the line below says the same in words.
- The line is a `role="status"`. It says that a scene is on, who did not answer and that something was changed by hand. The counting in between is only seen.
- Give the group a name with `aria-label`.
- With reduced motion all devices are asked at once and words change without movement.

## Related Components

- [ToggleButton](/components/toggle-button/): On or off, only on the page.
- [HomePlan](/components/home-plan/): The devices in their rooms.
- [LightPad](/components/light-pad/): One lamp in detail.
