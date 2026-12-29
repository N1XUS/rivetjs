---
title: Selection actions
description: "Pick a sentence with one press, or any selected text, and place a bar of actions under it."
template: guide
status: experimental
related: [foundations/gestures, foundations/text-transition]
---

`@rivetjs/cdk/selection-actions` picks a sentence of a text with one press, or takes what somebody selected, and places your bar of actions under it. The text stays as it is.

```tsx check
import { attachSelectionActions } from "@rivetjs/cdk/selection-actions";

export function askAbout(root: HTMLElement, ask: (text: string) => void) {
  const actions = attachSelectionActions(root);
  root.querySelector("[data-selection-bar] button")?.addEventListener("click", () => {
    if (actions.picked) ask(actions.picked.text);
    actions.clear();
  });
  return () => actions.destroy();
}
```

## Markup

The root has `data-selection-actions` and `position: relative`; inside is an element with `data-selection-bar` and `position: absolute; top: 0; left: 0`. Give the root `tabindex="0"` for the arrow keys.

```css
.text::highlight(rv-picked) {
  background-color: gold;
}
```

## Behavior

- `data-state="open"` and `data-side` on the bar, `data-picked` on the root while something is picked.
- A browser without custom highlights selects the sentence as text.
- Links, buttons and fields in the text keep their press. A drag selects, a double click selects a word.
- When your app changes the picked sentence, it stays picked with its new words.
