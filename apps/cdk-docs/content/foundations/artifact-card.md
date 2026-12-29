---
title: Artifact card
description: "A card that grows into a page of its frame and goes back, one element all the way."
template: guide
status: experimental
related: [foundations/layered-card, foundations/gestures]
---

`@rivetjs/cdk/artifact-card` lets a card grow into a page. It is the same element all the way, so its title cannot jump when a copy takes over: there is none.

```tsx check
import { attachArtifactCard } from "@rivetjs/cdk/artifact-card";

export function makePage(root: HTMLElement) {
  const card = attachArtifactCard(root, { onClose: () => card.set(false) });
  root.querySelector("[data-artifact-open]")?.addEventListener("click", () => card.set(true));
  return () => card.destroy();
}
```

## Markup

| Attribute | On |
| --- | --- |
| `data-artifact` | The root. It keeps the place of the card |
| `data-artifact-surface` | The element that grows, the only child of the root |
| `data-artifact-head` | Icon and title: they slide |
| `data-artifact-actions` | Buttons at the end of the title: they slide with that corner |
| `data-artifact-body` | The content of the page |
| `data-artifact-open`, `data-artifact-close` | The buttons that get the focus |
| `data-artifact-frame` | Around the card: the room the page fills. Without it, the window |

Your CSS says how the surface looks for each `data-state`: `closed`, `open`, `closing`. An open one is `position: absolute; inset: 0`.

## Behavior

- Siblings in the frame are inert while the page is open. Over the window, the rest of the document is hidden from screen readers and does not scroll.
- Font and text colour go with the card into the frame. Name its own CSS variables in `carries`.
- `onClosed` comes after the last picture: remove the content of the page there.
