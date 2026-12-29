---
title: Effort light
description: "The light, sparks and dust of the last level of a slider."
template: guide
status: experimental
related: [foundations/effects-sparks, components/slider]
---

`@rivetjs/cdk/effort-slider` adds one thing to a slider of yours: what happens at its last level. The slider itself is [Slider](/components/slider/).

```tsx check
import { attachEffortLight } from "@rivetjs/cdk/effort-slider";

export function lightUp(slider: HTMLElement) {
  const light = attachEffortLight(slider, { colors: ["#1f7bff", "#a92bff", "#ff3fb4"] });
  light.set(true);
  return () => light.destroy();
}
```

## Markup

| Attribute | On |
| --- | --- |
| `data-effort-thumb` | The handle: sparks come out of it |
| `data-effort-star` | One on the line for each level below the last, with an `svg` inside: the shape of the sparks |
| `data-effort-shine` | Optional: a strip that crosses the line once |
| `data-effort-ground` | Optional, around the slider: a panel whose floor and walls the sparks bounce off |

`set(true, true)` is for a page that starts at that level: colours and dust, no burst. While the light goes back, the root has `data-effort-back`.
