---
title: ChatTool
description: "One line for one tool call: what it does, how it stands, its details, and a question when it needs a yes."
template: reference
status: experimental
related: [components/approval-card, components/chain-of-thought, components/terminal, components/code-block]
---

`ChatTool` is one line for one call of a tool: what it does and how it stands. A press shows the details. A call that needs a yes asks in the same place, and the answer turns the question back into a line.

## Usage

```tsx
import { ChatTool } from "@rivetjs/ui/chat-tool";
```

::example{id=chat-tool-basic}

## Anatomy

Without children `ChatTool` draws everything from its props: the line, `facts`, input, output, error and the two buttons. With children you place the parts yourself. `ChatToolGroup` puts several calls behind one line.

```tsx
import { ChatTool } from "@rivetjs/ui/chat-tool";

export default () => (
  <ChatTool state="output-available">
    <ChatTool.Trigger>
      <ChatTool.StatusIcon />
      <ChatTool.Title title="Read the invoice" detail="2 pages" />
    </ChatTool.Trigger>
    <ChatTool.Content>
      <ChatTool.Facts items={[{ label: "Total", value: "$1,284.00" }]} />
      <ChatTool.Args input={{ file: "invoice.pdf" }} />
      <ChatTool.Result value={{ pages: 2 }} />
    </ChatTool.Content>
  </ChatTool>
);
```

| State              | Meaning                                  |
| ------------------ | ---------------------------------------- |
| `input-streaming`  | The input is still being written         |
| `input-available`  | It runs                                  |
| `requires-action`  | It waits for a yes or a no               |
| `output-available` | Done                                     |
| `output-error`     | Failed, `errorText` says why             |
| `output-denied`    | Somebody said no                         |

`ChatTool.Root` is the same component as `ChatTool`, `ChatToolGroup.Root` the same as `ChatToolGroup`.

## Examples

### Ask first

`requires-action` opens the call with its question. `title`, `detail` and `facts` say it in plain words; `isDestructive` makes the yes red.

::example{id=chat-tool-approval}

### Streaming

`state`, `argsText` and every other prop are live: the same card goes from input to result.

::example{id=chat-tool-streaming}

### Error

::example{id=chat-tool-error}

### Grouped

::example{id=chat-tool-grouped}

### Controlled

::example{id=chat-tool-controlled}

### Custom Layout

::example{id=chat-tool-composable}

## Customization

### Tailwind CSS

::example{id=chat-tool-custom-styles}

### Global CSS

```css
@layer components {
  .chat-tool {
    --chat-tool-radius: 12px;
    --chat-tool-inset: 10px;
  }
  .chat-tool__detail {
    color: var(--foreground);
  }
}
```

## Decisions

- A call opens when it asks and folds with the answer. `isAutoFolding={false}` leaves that to you.
- When the pressed button goes away with the question, focus moves to the line.
- In `title` and `detail` only the digits move when only a number has changed.
- Input and output are shown as JSON unless they are strings.

## Styling Reference

### CSS Classes

- `.chat-tool` - The card; declares the variables.
- `.chat-tool__heading`, `.chat-tool__trigger`, `.chat-tool__status-icon`, `.chat-tool__indicator` - The line.
- `.chat-tool__trigger-label`, `.chat-tool__tool-name`, `.chat-tool__tool-icon`, `.chat-tool__title`, `.chat-tool__detail` - The words in it.
- `.chat-tool__content`, `.chat-tool__body`, `.chat-tool__fold` - Parts that open and close.
- `.chat-tool__facts`, `.chat-tool__fact` - Names with values.
- `.chat-tool__args`, `.chat-tool__result`, `.chat-tool__code` - Input and output.
- `.chat-tool__error`, `.chat-tool__error-icon`, `.chat-tool__error-text` - The error.
- `.chat-tool__approval`, `.chat-tool__approval-text`, `.chat-tool__approval-actions` - The question.
- `.chat-tool-group`, `.chat-tool-group__trigger`, `.chat-tool-group__body` - Several calls.

### CSS Variables

| Variable             | Default               | Description             |
| -------------------- | --------------------- | ----------------------- |
| `--chat-tool-radius` | theme `--radius-3xl`  | Corner of the card      |
| `--chat-tool-inset`  | `calc(--spacing * 3)` | Space at the inner edge |

### Data Attributes

- `.chat-tool[data-state]`, `.chat-tool__status-icon[data-state]` - One of the states above.
- `.chat-tool[data-expanded="true"]` - It is open.

## API Reference

See the [full module API](/api/rivetjs/ui/chat-tool/) for every named export.

### ChatTool

::api{symbol="@rivetjs/ui/chat-tool#ChatToolRootProps"}

### ChatTool.Approval

::api{symbol="@rivetjs/ui/chat-tool#ChatToolApprovalProps"}

### Other parts

| Part         | Props                                    | Description                                       |
| ------------ | ---------------------------------------- | ------------------------------------------------- |
| `Trigger`    | `children`, `level` (`3`), `class`       | The line that is pressed                          |
| `StatusIcon` | `state`, `icon`, `class`                 | The mark; `icon` puts a lucide icon in its place  |
| `Title`      | `title`, `detail`, `class`               | Words that change with motion                     |
| `Icon`       | `class`                                  | A wrench                                          |
| `Content`    | `children`, `class`                      | The part that folds                               |
| `Facts`      | `items`, `dl` attributes                 | Names with values                                 |
| `Args`       | `input`, `label`, `div` attributes       | The input                                         |
| `Result`     | `value`, `label`, `div` attributes       | The output                                        |
| `Error`      | `children`, `div` attributes             | What went wrong                                   |

`ChatToolGroup` takes the props of [Disclosure](/components/disclosure/) and has the parts `Trigger` and `Content`.

### Labels

| Label       | Default                     |
| ----------- | --------------------------- |
| `running`   | `"Running"`                 |
| `completed` | `"Completed"`               |
| `failed`    | `"Failed"`                  |
| `denied`    | `"Rejected"`                |
| `waiting`   | `"Needs approval"`          |
| `input`     | `"Input"`                   |
| `result`    | `"Result"`                  |
| `error`     | `"The tool call failed."`   |
| `question`  | `"Allow this tool to run?"` |
| `approve`   | `"Approve"`                 |
| `reject`    | `"Reject"`                  |

## Accessibility

- The mark is an image with a name: "Running", "Completed", "Failed", "Rejected" or "Needs approval".
- The line is a button inside a heading with `aria-expanded`.
- An error is an alert.
- With reduced motion the card opens and the words change at once.

## Related Components

- [ApprovalCard](/components/approval-card/): a bigger question, with a command, several answers or steps.
- [ChainOfThought](/components/chain-of-thought/): all steps of one answer.
- [Terminal](/components/terminal/): the output of a command as it comes.
- [CodeBlock](/components/code-block/): code in an answer.
