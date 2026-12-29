---
title: Sparks and dust
description: "Small parts with weight that are thrown, bounce and fall, and dust that drifts down, as browser animations."
template: guide
status: experimental
related: [foundations/effects, foundations/effort-slider]
---

`@rivetjs/cdk/effects/sparks` throws small shapes that have weight: the air slows them, they fall, turn and bounce. Every flight is worked out once and played by the browser. You give the shape and the colours.

```tsx check
import { sparkBurst, throwSparks } from "@rivetjs/cdk/effects/sparks";

export function celebrate(layer: HTMLElement, star: Element, x: number, y: number) {
  const { width, height } = layer.getBoundingClientRect();
  const sparks = sparkBurst(x, y, { colors: ["gold", "tomato"], count: 16 });
  throwSparks(layer, sparks, { left: 0, right: width, floor: height }, star);
}
```

- `layer` is a positioned element over or behind your content; coordinates are its pixels.
- `push` in `sparkBurst` is the sideways speed of what threw them, in pixels per second.
- `letDustFall(layer, { colors })` lets fine dust drift down until you call the function it returns. It pauses out of view.
- With reduced motion nothing flies.
