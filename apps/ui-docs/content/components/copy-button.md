---
title: CopyButton
description: "Copies a text and says so: green check, or a clear way out when the browser refuses."
template: reference
status: experimental
related: [components/button, components/code-block, components/chat-message-actions, components/text-swap, components/tooltip]
---

Use it beside anything people take elsewhere: a key, a command, a link, a code. It says whether the copy worked, and when the browser refuses it selects the text, so Ctrl+C or Cmd+C finishes the job.

## Usage

```tsx
import { CopyButton } from "@rivetjs/ui/copy-button";
```

::example{id=copy-button-basic}

## Anatomy

```tsx
import { CopyButton } from "@rivetjs/ui/copy-button";

export default () => (
  <>
    <code id="command">npm create rivet@latest</code>
    <CopyButton source="#command" aria-label="Copy the command" />
    <CopyButton text="https://example.com/invite">Copy invite link</CopyButton>
  </>
);
```

- `text`: what to copy, a string or a function asked at press time.
- `source`: the element that shows the text (a ref, a function or a selector). Without `text`, its text is copied. Give a `source` whenever the text is on the page: it is what gets selected after a refusal.
- With both, `text` is copied and `source` is selected, for a shortened key for example.

## Examples

### Copy rows

Values in a settings page. The last row fails on purpose, to show the refusal.

::example{id=copy-button-rows}

### Sizes and variants

It is a [Button](/components/button/), so sizes, variants, `isDisabled` and `fullWidth` work as there. The default variant is `ghost`.

::example{id=copy-button-sizes}

### Custom icon and words

`icon` is the one at rest. The check and the alert stay.

::example{id=copy-button-custom-icon}

## Customization

### Tailwind CSS

::example{id=copy-button-custom-styles}

### Global CSS

```css
@layer components {
  .copy-button[data-status="copied"] {
    @apply bg-success text-success-foreground;
  }
}
```

## Results

|              | Copied                             | Refused                                  |
| ------------ | ---------------------------------- | ---------------------------------------- |
| Colour       | green tint, a small pop            | red tint, a short shake                  |
| Icon         | a check that draws itself          | an alert                                 |
| Label        | "Copied"                           | "Try again"                              |
| Message      | "Copied" (tooltip without a label) | "Couldn’t copy, text selected" (tooltip) |
| Back to rest | after 1.8 s                        | after 3.2 s                              |

An empty `text` counts as copied; a `source` without text is refused. Without a `source` the message is "Couldn’t copy". Change the words with `labels`.

## Styling Reference

### CSS Classes

- `.copy-button` - On the `.button` element.
- `.copy-button__icon` - Holds the three icons in one place: `.copy-button__copy`, `.copy-button__check`, `.copy-button__alert`.

### Data Attributes

- `[data-status="copied" | "refused"]` on the button - The result; absent at rest.
- `[data-slot]`: `copy-button`, `copy-button-icon`, `copy-button-status`, `copy-button-message`.

## API Reference

See the [full module API](/api/rivetjs/ui/copy-button/) for every named export and prop type.

### CopyButton

| Prop             | Type                                       | Default                  | Description                                                |
| ---------------- | ------------------------------------------ | ------------------------ | ---------------------------------------------------------- |
| `text`           | `string \| () => string`                   | the text of `source`     | The text to copy                                           |
| `source`         | `string \| () => Element \| null`          | -                        | The element that shows the text                            |
| `children`       | `Content`                                  | -                        | The label; without it the button shows the icon alone      |
| `aria-label`     | `string`                                   | `"Copy"` without a label | Accessible name                                            |
| `icon`           | `Content \| null`                          | two sheets               | The icon at rest, `null` for none                          |
| `labels`         | `CopyButtonLabels`                         | English                  | Every word, see below                                      |
| `onCopy`         | `(copied: boolean) => void`                | -                        | Called with the result                                     |
| `onStatusChange` | `(status?: "copied" \| "refused") => void` | -                        | The same, and `undefined` when the button is at rest again |
| `copiedFor`      | `number`                                   | `1800`                   | How long "copied" shows, in ms                             |
| `refusedFor`     | `number`                                   | `3200`                   | How long a refusal shows, in ms                            |
| `variant`        | as on `Button`                             | `"ghost"`                | Look                                                       |
| `size`           | `"sm" \| "md" \| "lg"`                     | `"md"`                   | Size                                                       |
| `class`          | `string`                                   | -                        | Additional CSS classes                                     |

Also takes the other `Button` props except `onPress` and `isIconOnly`. For your own markup, use [`copyWithStatus`](site:cdk/foundations/clipboard/).

### Labels

| Label      | Default                          |
| ---------- | -------------------------------- |
| `copy`     | "Copy", the name without a label |
| `copied`   | "Copied"                         |
| `retry`    | "Try again"                      |
| `refused`  | "Couldn’t copy"                  |
| `selected` | "Couldn’t copy, text selected"   |

## Accessibility

- The result is spoken once by a `role="status"` element beside the button.
- An icon button keeps its name; say what is copied: "Copy the API key", not "Copy".
- Icon, colour and words change together, so the result does not depend on colour.
- With reduced motion there is no pop, no shake and no drawing.
- After a refusal focus moves only when `source` is a text field: its selection can be copied only while it has focus.

## Related Components

- [Button](/components/button/): The base.
- [CodeBlock](/components/code-block/): Code with a copy button.
- [ChatMessageActions](/components/chat-message-actions/): Copy a message, with the same behaviour.
- [TextSwap](/components/text-swap/): Changes the label.
