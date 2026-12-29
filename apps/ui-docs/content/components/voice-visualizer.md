---
title: VoiceVisualizer
description: "Five bars that show who is speaking in a voice call: idle, connecting, listening, thinking, speaking."
template: reference
status: experimental
related: [components/waveform, components/avatar, components/audio-player, showcase/voice]
---

A small sign of who speaks and what the assistant does now. For the last seconds of a voice use a live [Waveform](/components/waveform/).

## Usage

```tsx
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";
```

::example{id=voice-visualizer-basic}

## Anatomy

```tsx
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";

export default () => (
  <VoiceVisualizer state="listening">
    <VoiceVisualizer.Bars />
  </VoiceVisualizer>
);
```

The bars are there without children too.

## Examples

### Call participants

::example{id=voice-visualizer-participants}

One line of the card says who speaks, so the bars have `statusLabel=""`. Several status texts at once would talk over each other.

### Sizes and colours

::example{id=voice-visualizer-sizes}

`spacing="tight"` makes the gaps smaller at every size.

### Bars and languages

::example{id=voice-visualizer-languages}

## Customization

### Tailwind CSS

::example{id=voice-visualizer-custom-styles}

### Global CSS

```css
@layer components {
  .voice-visualizer {
    --voice-visualizer-gap: 2px;
  }
}
```

The variables are set on the root, so give them to `.voice-visualizer` itself, not to a parent.

## Voice

- `stream`: a microphone or call stream. It is read, never stopped.
- `voice`: any source from [`@rivetjs/cdk/voice`](site:cdk/foundations/voice/), such as `followElement(audio).read`.
- Without either the bars move on their own.

The level is read once per drawn frame, only while the bars are on screen, and only in the states `listening` and `speaking`.

## Styling Reference

### CSS Classes

- `.voice-visualizer`, sizes `--sm` (20 × 16) `--md` (40 × 32) `--lg` (96 × 64), colours `--default` `--accent` `--current`, `--tight`
- `.voice-visualizer__bars`, `.voice-visualizer__bar`, `.voice-visualizer__status`

### Data Attributes

- `[data-state]`: `idle`, `connecting`, `listening`, `thinking`, `speaking`
- `[data-disabled="true"]`

### CSS Variables

| Variable                       | Default   | Description        |
| ------------------------------ | --------- | ------------------ |
| `--voice-visualizer-height`    | by `size` | Height             |
| `--voice-visualizer-bar-width` | by `size` | Width of a bar     |
| `--voice-visualizer-gap`       | by `size` | Space between bars |

## API Reference

See the [full module API](/api/rivetjs/ui/voice-visualizer/) for every named export.

### VoiceVisualizer

::api{symbol="@rivetjs/ui/voice-visualizer#VoiceVisualizerRootProps"}

## Accessibility

- The bars are hidden from assistive technology. The state is a polite status text; change the words with `labels`, one text at a time with `statusLabel`, or pass `""` when text next to it says the same.
- With reduced motion each state is one still picture.

## Related Components

- [Waveform](/components/waveform/): The last seconds of a voice.
- [VoiceOrb](/components/voice-orb/): The large face of a call.
- [Avatar](/components/avatar/): The person beside the bars.
