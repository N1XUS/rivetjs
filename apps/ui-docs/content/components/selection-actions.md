---
title: SelectionActions
description: "Press a sentence of a text, or select any words, and choose what to do with them."
template: reference
status: experimental
related: [components/prompt-input, components/markdown, components/text-swap, components/toolbar]
---

People want to ask about one sentence of a long answer. One press picks it, a second press lets go, and a small bar offers what your app can do with it.

## Usage

```tsx
import { SelectionActions } from "@rivetjs/ui/selection-actions";
```

::example{id=selection-actions-basic}

What an action does is yours: `onAction` gets the picked text.

## Anatomy

```tsx
import { SelectionActions } from "@rivetjs/ui/selection-actions";

export default () => (
  <SelectionActions>
    <SelectionActions.Content>Any text or elements</SelectionActions.Content>
    <SelectionActions.Bar>
      <SelectionActions.Action onAction={({ text }) => console.log(text)}>Ask</SelectionActions.Action>
    </SelectionActions.Bar>
  </SelectionActions>
);
```

## Examples

### Ask in a chat

::example{id=selection-actions-ask}

The content can be anything that renders text, here [Markdown](/components/markdown/). The quote over the field is `SwipeReply.Quote`, the same as for an [answer to a message](/components/swipe-reply/).

### Selected text only

::example{id=selection-actions-selected-only}

## Decisions

- Nothing is written into your text. The mark is a [custom highlight](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API); a browser without it selects the sentence instead.
- The bar slides to the next sentence. It stands under the last line, or above the first where there is no room.
- Sentences are found by the browser for the language of the text: set `lang` when it differs from the page.
- When an action changes the words, the same sentence stays picked. Set `closes={false}` on that action.
- Links and buttons in the text keep their press.

## Styling Reference

- `.selection-actions`, `.selection-actions__content`, `.selection-actions__bar`, `.selection-actions__action`
- `[data-picked]` on the root, `[data-state="open"]` and `[data-side]` on the bar.
- `--selection-actions-mark`: colour behind a picked sentence.

## API Reference

See the [full module API](/api/rivetjs/ui/selection-actions/) for every named export.

### SelectionActions

::api{symbol="@rivetjs/ui/selection-actions#SelectionActionsRootProps"}

### SelectionActions.Action

[Button](/components/button/) props, and:

::api{symbol="@rivetjs/ui/selection-actions#SelectionActionsActionProps"}

### PickedText

::api{symbol="@rivetjs/ui/selection-actions#PickedText"}

### useSelectionActions

For a component of yours inside: `picked()` and `clear()`.

## Accessibility

- The text can be focused. Arrow keys go from sentence to sentence, Tab goes to the actions, Escape lets go.
- The bar is a toolbar. While nothing is picked it is out of reach.

## Related Components

- [PromptInput](/components/prompt-input/): Where a question about the text goes.
- [TextSwap](/components/text-swap/): For words that change in place.
