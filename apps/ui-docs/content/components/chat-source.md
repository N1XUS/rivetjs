---
title: ChatSource
description: "Where an answer comes from: a pill in the text with a preview, and one line that opens into all sources."
template: reference
status: experimental
related: [components/chat-message, components/hover-card, components/disclosure]
---

`ChatSource` is a small pill that leads to a source. Resting on it shows a preview; on a phone the first tap does. `ChatSources` puts all sources of an answer behind one line, and their icons fly out into the pills when it opens.

## Usage

```tsx
import { ChatSource, ChatSources } from "@rivetjs/ui/chat-source";
```

::example{id=chat-source-basic}

## Anatomy

`ChatSources` draws the line and the pills from `sources`. The parts below are what it draws; give your own children to change one of them.

```tsx
import { ChatSource, ChatSources } from "@rivetjs/ui/chat-source";

const sources = [{ href: "https://example.com/tides", title: "Tide tables" }];

export default () => (
  <ChatSources sources={sources}>
    <ChatSources.Trigger>
      <ChatSources.Favicons />
      Sources
    </ChatSources.Trigger>
    <ChatSources.Content>
      <ChatSources.List>{(source) => <ChatSource href={source.href} title={source.title} />}</ChatSources.List>
    </ChatSources.Content>
  </ChatSources>
);
```

A `ChatSource` has the parts `Trigger`, `Icon`, `Title` and `Preview`. A source has `href`, `title`, `description` and `faviconUrl`. `ChatSource.Root` and `ChatSources.Root` are the components themselves.

## Examples

### Grouped

::example{id=chat-source-grouped}

### Stacked Favicons

`ChatSources.Favicons` shows the first icons in the line, four unless you set `max`.

::example{id=chat-source-stacked-favicons}

### Document

Without `href` the source is a document: a file icon and no link.

::example{id=chat-source-document}

### Custom Pill

Children replace the pill. `enablePreview` turns the preview on for them.

::example{id=chat-source-composable}

## Customization

### Tailwind CSS

::example{id=chat-source-custom-styles}

### Global CSS

```css
@layer components {
  .chat-source__trigger {
    border-radius: 6px;
  }
  .chat-source__preview {
    max-width: 280px;
  }
}
```

## Decisions

- With a finger the first tap opens the preview and the second follows the link. With a mouse or the keyboard the first press follows it.
- Without `title` the pill shows the domain, without `faviconUrl` the first letter.
- A pill without `description` still has a preview when it leads to a page. `enablePreview={false}` turns it off.
- `isAnimated={false}` on `ChatSources` opens the list without flying icons.

## Styling Reference

### CSS Classes

- `.chat-source`, `.chat-source__trigger`, `.chat-source__trigger-link` - The pill.
- `.chat-source__icon`, `.chat-source__icon-fallback`, `.chat-source__document-icon`, `.chat-source__title` - What stands in it.
- `.chat-source__preview`, `.chat-source__preview-site`, `.chat-source__preview-domain`, `.chat-source__preview-title`, `.chat-source__preview-description` - The preview.
- `.chat-sources`, `.chat-sources__heading`, `.chat-sources__trigger`, `.chat-sources__favicons`, `.chat-sources__favicon`, `.chat-sources__indicator` - The line.
- `.chat-sources__content`, `.chat-sources__body`, `.chat-sources__list` - The list.

### Data Attributes

- `.chat-source[data-source-type]` - `url` or `document`.
- `.chat-sources[data-expanded="true"]` - The list is open.

## API Reference

See the [full module API](/api/rivetjs/ui/chat-source/) for every named export.

### ChatSource

::api{symbol="@rivetjs/ui/chat-source#ChatSourceRootProps"}

### ChatSources

::api{symbol="@rivetjs/ui/chat-source#ChatSourcesRootProps"}

### ChatSources.List

::api{symbol="@rivetjs/ui/chat-source#ChatSourcesListProps"}

### ChatSources.Favicons

::api{symbol="@rivetjs/ui/chat-source#ChatSourcesFaviconsProps"}

### Labels

| Label   | Default                            |
| ------- | ---------------------------------- |
| `count` | `(count) => "1 source"`, `"4 sources"` |

## Accessibility

- A pill with `href` is a link and opens in a new tab with `rel="noopener noreferrer"`.
- The preview repeats what stands behind the link. Do not put anything in it that is needed.
- The line is a button inside a heading with `aria-expanded`.
- With reduced motion the list opens at once and no icon flies.
- Without JavaScript the pills are plain links.

## Related Components

- [Markdown](/components/markdown/): the answer the pills stand in.
- [HoverCard](/components/hover-card/): a preview for any other link.
- [ChatAttachment](/components/chat-attachment/): files a person sent.
