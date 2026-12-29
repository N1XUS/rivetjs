---
title: ChainOfThought
description: "The steps behind an answer in one line that opens: it plays while the agent works and folds when it is done."
template: reference
status: experimental
related: [components/chat-tool, components/text-shimmer, components/disclosure, components/streaming-text]
---

`ChainOfThought` keeps the steps behind an answer out of the way: one line says what happened and how long it took, a press shows the steps. While the agent works it is open, and a moment after the end it folds by itself.

## Usage

```tsx
import { ChainOfThought } from "@rivetjs/ui/chain-of-thought";
```

::example{id=chain-of-thought-basic}

## Anatomy

```tsx
import { ChainOfThought } from "@rivetjs/ui/chain-of-thought";

export default () => (
  <ChainOfThought>
    <ChainOfThought.Trigger label="Found two venues in" duration={5000} />
    <ChainOfThought.Content>
      <ChainOfThought.Steps>
        <ChainOfThought.Step label="Searched the map" detail="12 found" status="complete" />
      </ChainOfThought.Steps>
    </ChainOfThought.Content>
  </ChainOfThought>
);
```

`ChainOfThought.Root` is the same component as `ChainOfThought`.

## Examples

### While it works

Change `isStreaming`, `label`, `duration` and the `status` of the steps from your own state. The words and the seconds change in place.

::example{id=chain-of-thought-agent-trace-streaming}

### Step Status

A step is `complete`, `active`, `pending` or `error`. `icon` puts a lucide icon in the ring, and children stand under the label.

::example{id=chain-of-thought-agent-trace}

### Streamed Words

[StreamingText](/components/streaming-text/) as the label writes a step letter by letter.

::example{id=chain-of-thought-streaming}

### Controlled

`isExpanded` takes a value, an accessor or a signal.

::example{id=chain-of-thought-controlled}

## Customization

### Tailwind CSS

::example{id=chain-of-thought-custom-styles}

### Global CSS

```css
@layer components {
  .chain-of-thought {
    --chain-of-thought-marker: 24px;
  }
  .chain-of-thought__step-detail {
    font-variant-numeric: tabular-nums;
  }
}
```

## Decisions

- It opens when `isStreaming` starts and folds 1.3 seconds after it ends. Once a person has opened or folded it, it stays the way they left it. `isAutoFolding={false}` turns this off.
- `duration` is shown from one second on, so a quick answer does not say "0 s".
- The first picture does not move, also when it comes from the server in the middle of a run.

## Styling Reference

### CSS Classes

- `.chain-of-thought` - The root.
- `.chain-of-thought__heading`, `.chain-of-thought__trigger`, `.chain-of-thought__trigger-icon`, `.chain-of-thought__label`, `.chain-of-thought__duration`, `.chain-of-thought__indicator` - The line that is pressed.
- `.chain-of-thought__content`, `.chain-of-thought__body`, `.chain-of-thought__steps` - The part that folds.
- `.chain-of-thought__step`, `.chain-of-thought__step-marker`, `.chain-of-thought__step-icon` - A step and its mark.
- `.chain-of-thought__step-body`, `.chain-of-thought__step-label`, `.chain-of-thought__step-detail`, `.chain-of-thought__step-content` - The words of a step.

### CSS Variables

| Variable                    | Default | Description       |
| --------------------------- | ------- | ----------------- |
| `--chain-of-thought-marker` | `28px`  | Size of the marks |

### Data Attributes

- `.chain-of-thought[data-streaming="true"]` - It works.
- `.chain-of-thought[data-expanded="true"]` - It is open.
- `.chain-of-thought__step[data-status]` - `complete`, `active`, `pending` or `error`.

## API Reference

See the [full module API](/api/rivetjs/ui/chain-of-thought/) for every named export.

### ChainOfThought

::api{symbol="@rivetjs/ui/chain-of-thought#ChainOfThoughtRootProps"}

### ChainOfThought.Trigger

::api{symbol="@rivetjs/ui/chain-of-thought#ChainOfThoughtTriggerProps"}

### ChainOfThought.Step

::api{symbol="@rivetjs/ui/chain-of-thought#ChainOfThoughtStepProps"}

`Content` and `Steps` take `class` and `children`; `Steps` also takes `div` attributes.

## Accessibility

- The line is a button inside a heading (`level`, default 3) with `aria-expanded`. Enter and Space open it.
- The steps are a list. The marks are hidden from assistive technology: say in the label or the detail that a step failed.
- With reduced motion the words change at once and nothing slides.

## Related Components

- [ChatTool](/components/chat-tool/): one call with its input and its result.
- [AgentPlan](/components/agent-plan/): the steps of a longer job, with a way to try again.
- [StreamingText](/components/streaming-text/): the answer that comes after.
- [Disclosure](/components/disclosure/): any other part that folds.
