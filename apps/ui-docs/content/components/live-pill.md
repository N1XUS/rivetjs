---
title: LivePill
description: "A small live status that changes shape between scenes, with elements that travel along."
template: reference
status: experimental
related: [components/morph-button, components/voice-orb, components/waveform, components/toast]
---

Use it for one thing that goes on while people do something else: a call, a song, a timer, a delivery. Every state is a scene you lay out like any other markup. The pill moves from any scene to any other, also when the next one comes before the last one has settled.

For a message that comes once and goes away, use a [Toast](/components/toast/).

## Usage

::example{id=live-pill-basic}

## Anatomy

```tsx
import { LivePill } from "@rivetjs/ui/live-pill";

export default () => (
  <LivePill aria-label="Player" defaultScene="small">
    <LivePill.Part pull={{ from: "small", to: "open" }}>
      <LivePill.Scene name="small" label="Playing Low Sun" to="open" pressLabel="Open the player">
        <LivePill.Item name="cover">…</LivePill.Item>
        <LivePill.Item name="title">Low Sun</LivePill.Item>
      </LivePill.Scene>
      <LivePill.Scene name="open" label="Playing Low Sun by Field Notes">
        <LivePill.Item name="cover">…</LivePill.Item>
        <LivePill.Item name="title">Low Sun</LivePill.Item>
        <LivePill.Action name="main" to="small">
          Close
        </LivePill.Action>
      </LivePill.Scene>
    </LivePill.Part>
  </LivePill>
);
```

## Examples

### Scenes that follow each other

::example{id=live-pill-delivery}

Set `scene` from your own state when something else decides, such as an order on a server. You may change it at any moment: the pill goes on from what is on the screen.

### Pull, and two at once

::example{id=live-pill-pull}

`pull` names two scenes a finger can move between. Give the same change to a press, so it works without the gesture.

Two `LivePill.Part` make two shapes. A part that has no scene for the current name joins its neighbour; when it gets one, it splits off like a drop. Name a scene after several states, `name="music both"`, when a part looks the same in all of them.

### With a voice orb

::example{id=live-pill-assistant}

Anything can be an item. A component that is in two scenes is there twice, so give both the same state.

## News in a scene that shows

A scene may change while it shows: one more minute, another song. The pill goes to its new size on its spring, also when the next change comes on the way.

- An icon that is replaced turns into the next one: `{isDone() ? <Icon icon={Check} /> : <Icon icon={Package} />}`.
- Put words into a [TextSwap](/components/text-swap/) and numbers into an [AnimatedNumber](/components/animated-number/). Plain text changes at once. Words that begin with a digit need `dir="auto"` on a right-to-left page.

```tsx
import { LivePill } from "@rivetjs/ui/live-pill";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const Title = (props: { step: string }) => (
  <LivePill.Item name="title">
    <TextSwap animation="status">{props.step}</TextSwap>
  </LivePill.Item>
);
```

[An order in a LivePill](/components/order-tracker/#inside-a-livepill) shows it.

## Names make the movement

Give an item in two scenes the same `name` when it is the same thing, or when one takes the place of the other.

- The same picture or word travels and changes its size.
- Another picture or word under the same name turns into the new one on the way.
- `LivePill.Action` changes its width and colour, and its icon and word move on their own.
- What has no counterpart goes out with the edge it is near. What is new comes in one after another.

Pair things that sit on the same side. Two buttons that swap places cross each other on the way.

## With other components

- [VoiceOrb](/components/voice-orb/) and [Waveform](/components/waveform/): Listening and speaking.
- [AnimatedNumber](/components/animated-number/): Minutes that count down in a scene.
- [ProgressBar](/components/progress-bar/): How far an upload is.

## Styling Reference

### CSS Classes

- `.live-pill` - The place around the parts.
- `.live-pill__part` - One shape.
- `.live-pill__scene` - One layout of a shape. Set its width and padding here.
- `.live-pill__press` - The button over a whole scene.
- `.live-pill__item` - Something that travels.
- `.live-pill__action` - A button. Colours: `--default`, `--accent`, `--success`, `--danger`.

### CSS Variables

- `--live-pill-background`, `--live-pill-foreground` - Colours. The background must be opaque and one colour.
- `--live-pill-radius` - Radius of the scenes. Default `2.25rem`.
- `--scene-progress` - `0` at `from`, `1` at `to`. Set on a part with `pull` when `onProgress` is given.

### Data Attributes

- `[data-scene]` on the pill - Name of the current scene.
- `[data-moving]` on the pill - Between two scenes.
- `[data-slot]`: `live-pill`, `live-pill-part`, `live-pill-scene`, `live-pill-press`, `live-pill-item`, `live-pill-action`.

## API Reference

See the [full module API](/api/rivetjs/ui/live-pill/) for every named export and prop type.

### LivePill

| Prop            | Type                                         | Default | Description                                         |
| --------------- | -------------------------------------------- | ------- | --------------------------------------------------- |
| `scene`         | `string \| Signal<string> \| (() => string)` | -       | The scene that shows (controlled)                   |
| `defaultScene`  | `string`                                     | -       | The first scene (uncontrolled)                      |
| `onSceneChange` | `(scene: string) => void`                    | -       | A press or a pull asks for a scene                  |
| `onProgress`    | `(progress: number) => void`                 | -       | Called during a pull and until it rests, `0` to `1` |
| `isDisabled`    | `boolean`                                    | `false` | The pill cannot be pulled                           |
| `isSilent`      | `boolean`                                    | `false` | No vibration when a pull changes the scene          |
| `aria-label`    | `string`                                     | -       | What the pill is about, such as "Delivery"          |

### LivePill.Part

| Prop   | Type                           | Default | Description                          |
| ------ | ------------------------------ | ------- | ------------------------------------ |
| `pull` | `{ from: string; to: string }` | -       | Two scenes a finger can move between |

### LivePill.Scene

| Prop         | Type         | Default | Description                                            |
| ------------ | ------------ | ------- | ------------------------------------------------------ |
| `name`       | `string`     | -       | Name of the scene, or several separated by spaces      |
| `label`      | `string`     | -       | What it says in a few words. Read out when it comes in |
| `to`         | `string`     | -       | The scene is a button that goes to this scene          |
| `onPress`    | `() => void` | -       | The scene is a button                                  |
| `pressLabel` | `string`     | `label` | Name of that button                                    |

### LivePill.Item

| Prop   | Type     | Default | Description                              |
| ------ | -------- | ------- | ---------------------------------------- |
| `name` | `string` | -       | The same name in two scenes is one thing |

### LivePill.Action

| Prop         | Type                                             | Default     | Description                        |
| ------------ | ------------------------------------------------ | ----------- | ---------------------------------- |
| `name`       | `string`                                         | -           | As on an item                      |
| `icon`       | `Content`                                        | -           | Next to the word                   |
| `children`   | `Content`                                        | -           | The word. Without it: `aria-label` |
| `color`      | `"default" \| "accent" \| "success" \| "danger"` | `"default"` | Background and text                |
| `to`         | `string`                                         | -           | Goes to this scene                 |
| `onPress`    | `() => void`                                     | -           | Pressed                            |
| `isDisabled` | `boolean`                                        | `false`     | Cannot be pressed                  |

For your own markup, use [`attachScenes`](https://cdk.rivetjs.severyn.pro/foundations/scenes/).

## Accessibility

- Give every scene a `label`. It is read out politely when the scene comes in, and it names the group.
- Scenes that do not show are hidden from the keyboard and from screen readers.
- When focus was on something that goes away, it moves to the item with the same name, or else to the scene.
- A number that counts in a scene is not read out. Change the scene or the `label` when people should hear it.
- With reduced motion scenes change at once.

## Related Components

- [MorphButton](/components/morph-button/): A button that shows its own progress.
- [Morph](/components/morph/): A pill that opens a panel.
- [Toast](/components/toast/): Short messages.
