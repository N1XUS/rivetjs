---
title: ChatAttachment
description: "Files in a prompt or a message: chips and cards with a preview, a list that moves when one comes or goes, picking and dropping."
template: reference
status: experimental
related: [components/prompt-input, components/message-flight, components/chat-message]
---

`ChatAttachment` shows one file: a small picture or an icon for its kind, the name, and a button that takes it away. `ChatAttachmentGroup` holds the files of a message, `ChatAttachmentInput` picks and drops them.

## Usage

```tsx
import { ChatAttachment, ChatAttachmentGroup, ChatAttachmentInput } from "@rivetjs/ui/chat-attachment";
```

::example{id=chat-attachment-basic}

## Anatomy

A file needs only its `name`. The parts below are what it draws; give your own children to change one.

```tsx
import { ChatAttachment, ChatAttachmentGroup } from "@rivetjs/ui/chat-attachment";

export default () => (
  <ChatAttachmentGroup>
    <ChatAttachment name="lease-2027.pdf" size={318200}>
      <ChatAttachment.Preview>
        <ChatAttachment.Icon />
      </ChatAttachment.Preview>
      <ChatAttachment.Info>
        <ChatAttachment.Name />
        <ChatAttachment.Size />
      </ChatAttachment.Info>
      <ChatAttachment.Remove onPress={() => {}} />
    </ChatAttachment>
  </ChatAttachmentGroup>
);
```

`ChatAttachmentInput` wraps the composer and has the parts `Trigger` (the button that picks) and `Dropzone`. `ChatAttachment.Root` and `ChatAttachmentInput.Root` are the components themselves.

## Examples

### Cards

`layout="card"` has room for the size, and shows pictures as tiles.

::example{id=chat-attachment-cards}

### Files from a list

With `items` the group draws one file per entry, and the others close up when one goes. `getKey` says what a file is known by if it has neither `id` nor `name`.

::example{id=chat-attachment-grouped}

### In the composer

`PromptInput.Attachments` takes the same `items`: one row that scrolls sideways. `Dropzone` with `render` makes the composer itself the place to drop. With `flight` the files fly over the message when it is sent.

::example{id=chat-attachment-composer}

### Disabled

`isDisabled` of `ChatAttachmentInput` stops picking and dropping. It follows a signal.

::example{id=chat-attachment-disabled}

## Customization

### Tailwind CSS

::example{id=chat-attachment-custom-styles}

### Global CSS

```css
@layer components {
  .chat-attachment {
    border-radius: 8px;
  }
  .chat-attachment__name {
    max-width: 140px;
  }
}
```

## Decisions

- The kind of a file comes from `mimeType`, then from the ending of its name. `mediaType` overrides both.
- `accept` also filters dropped files. `onFilesSelected` is not called when nothing is left.
- If you make object URLs for `src`, revoke them when the file is taken away or sent.

`inferChatAttachmentFileKind(mimeType, name)` and `formatChatAttachmentSize(bytes)` are the helpers it uses itself.

## Styling Reference

### CSS Classes

- `.chat-attachment` - One file.
- `.chat-attachment__preview`, `.chat-attachment__preview-image`, `.chat-attachment__preview-video`, `.chat-attachment__icon` - The picture or the icon.
- `.chat-attachment__info`, `.chat-attachment__name`, `.chat-attachment__size` - The words.
- `.chat-attachment__remove` - The button.
- `.chat-attachment-group`, `.chat-attachment-group__list` - The files of a message.
- `.chat-attachment-input`, `.chat-attachment-input__dropzone` - Picking and dropping.

### Data Attributes

- `.chat-attachment[data-layout]` - `chip` or `card`.
- `.chat-attachment[data-variant]` - `media` with a preview, else `file`.
- `.chat-attachment[data-kind]` - `pdf`, `image`, `archive`, `code` and so on.
- `[data-drop-target]` - A file is held over the drop target.

## API Reference

See the [full module API](/api/rivetjs/ui/chat-attachment/) for every named export.

### ChatAttachment

::api{symbol="@rivetjs/ui/chat-attachment#ChatAttachmentRootProps"}

### ChatAttachmentGroup

::api{symbol="@rivetjs/ui/chat-attachment#ChatAttachmentGroupProps"}

### ChatAttachmentInput

::api{symbol="@rivetjs/ui/chat-attachment#ChatAttachmentInputRootProps"}

`Trigger` takes [Button](/components/button/) props, `Dropzone` takes `render` or children.

## Accessibility

- The group is named "Attachments"; change it with `aria-label`.
- The button is named "Remove" and the name of the file. `removeLabel` replaces it.
- When a file is taken away with the keyboard, the next one takes the focus, and after the last one the text field does.
- Dropping is a shortcut. The trigger does the same with a press.
- With reduced motion files come and go at once.

## Related Components

- [PromptInput](/components/prompt-input/): the composer around the files.
- [MessageFlight](/components/message-flight/): how a sent message gets to its place.
- [DropZone](/components/drop-zone/): files outside a chat.
