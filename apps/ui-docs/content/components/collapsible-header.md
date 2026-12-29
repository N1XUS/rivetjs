---
title: CollapsibleHeader
description: "A page header that folds into a bar with the scroll: a picture with a title, or a large title with search."
template: reference
status: experimental
related: [components/header, components/navbar, components/pull-to-refresh, components/index-rail]
---

Use it at the top of a page on a phone. It gives the page a face when it opens and gives the space back when people read on.

## Usage

```tsx
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";
```

::example{id=collapsible-header-basic}

## Anatomy

```tsx
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";

export default () => (
  <div class="isolate h-96 overflow-y-auto">
    <CollapsibleHeader>
      <CollapsibleHeader.Title>Notes</CollapsibleHeader.Title>
      <CollapsibleHeader.Search>Search</CollapsibleHeader.Search>
      <CollapsibleHeader.Actions>Edit</CollapsibleHeader.Actions>
    </CollapsibleHeader>
    <p>What scrolls</p>
  </div>
);
```

- Make it the first child of what scrolls, or of a box as high as the page. It keeps its own space free.
- Give a scroll container of your own the class `isolate`, so nothing in it lies above the header.
- The folded bar is 56 px high.

## Examples

### Cover

::example{id=collapsible-header-album}

`variant="cover"` has a `Cover` with a picture, an optional round `Avatar`, a `Title` and a `Subtitle`. The title makes room for the avatar and for a button at the start. The shade below the picture keeps white text readable, also on a bright picture.

### Large Title and Search

::example{id=collapsible-header-settings}

The search field folds first, then the title moves to the middle of the bar. When the focus goes into the field, the header opens.

### Custom Parts

::example{id=collapsible-header-custom-parts}

Any element can be a part of the header: place it with classes, and with `data-header-progress` it knows how far the header is folded. `render` gives the title another level.

## Customization

### Tailwind CSS

::example{id=collapsible-header-custom-styles}

### Global CSS

```css
@layer components {
  .collapsible-header--cover {
    --collapsible-header-height: 220px;
    --collapsible-header-tint: rgb(0 0 0 / 75%);
  }

  .collapsible-header__title {
    font-family: var(--font-serif);
  }
}
```

The header sets these variables on itself, so a value on a parent does not reach it.

## Settling

The header does not stop halfway. When a finger lets go it goes to the nearer end; after a mouse wheel or an arrow key it goes on the way the scroll went. Turn this off with `isSettling={false}` when a short page should stay exactly where it was left.

## Use the progress

- In CSS: give your own element in the header the attribute `data-header-progress`. It and everything in it get `--collapsible-header-progress`, 0 open to 1 folded.
- In code: `onProgress` is called with the same number on every frame. Do not write a signal there that rebuilds a list.

```css
.my-badge {
  opacity: calc(1 - var(--collapsible-header-progress));
}
```

## Styling Reference

### CSS Classes

- `.collapsible-header` - The header. `.collapsible-header--cover`, `.collapsible-header--large-title`.
- `.collapsible-header__cover`, `.collapsible-header__picture`, `.collapsible-header__shade`, `.collapsible-header__tint` - The picture and what lies on it.
- `.collapsible-header__avatar`, `.collapsible-header__title`, `.collapsible-header__subtitle` - Avatar and text.
- `.collapsible-header__background` - Behind the large title.
- `.collapsible-header__search`, `.collapsible-header__search-content` - The part that folds first.
- `.collapsible-header__actions` - Buttons in a corner.

### CSS Variables

- `--collapsible-header-tint` - Colour over the folded picture.
- `--collapsible-header-background` - Colour behind the large title. Set it when the page is not `--background`.
- `--collapsible-header-height` - The open height: 176px with a cover, 96px with a large title, 144px with search. Everything finds its way from there. Not below 120px with a cover.
- `--collapsible-header-length` - The scroll until it is folded. It follows from the height.
- `--collapsible-header-progress` - See above.

### Data Attributes

- `[data-folded]` on the header - It is folded.
- `[data-side="start" | "end"]` on the actions.
- `[data-slot]`: `collapsible-header`, `collapsible-header-cover`, `collapsible-header-picture`, `collapsible-header-avatar`, `collapsible-header-title`, `collapsible-header-subtitle`, `collapsible-header-background`, `collapsible-header-search`, `collapsible-header-actions`.

## API Reference

See the [full module API](/api/rivetjs/ui/collapsible-header/) for every named export and prop type.

### CollapsibleHeader

| Prop         | Type                         | Default         | Description                         |
| ------------ | ---------------------------- | --------------- | ----------------------------------- |
| `variant`    | `"cover" \| "large-title"`   | `"large-title"` | Which header                        |
| `isSettling` | `boolean`                    | `true`          | Rests open or folded, never between |
| `onProgress` | `(progress: number) => void` | -               | 0 open, 1 folded. Read once         |

### CollapsibleHeader.Cover, .Avatar, .Title, .Subtitle, .Search

They take `children` and the props of their element. `Title` is an `h1`, or what its `render` returns: `render={(props) => <h2 {...props} />}`. `Subtitle` is a `p`, the others are a `div`. Links and buttons in all of them can be pressed.

### CollapsibleHeader.Actions

| Prop   | Type               | Default | Description  |
| ------ | ------------------ | ------- | ------------ |
| `side` | `"start" \| "end"` | `"end"` | Which corner |

All take the props of their element too. For your own markup, use [`attachCollapsibleHeader`](site:cdk/foundations/collapsible-header/).

## Accessibility

- The title is the heading of the page. Have only one `h1`; in a part of a page, use `render`.
- A picture in `Cover` is decoration: give it an empty `alt`.
- The search field stays in the tab order while it is folded away, and opens the header when it gets the focus.
- With reduced motion the header still follows the scroll, but the picture does not drift and settling is instant.
- Right to left: title, avatar and buttons change sides.

## Related Components

- [Navbar](/components/navbar/): A bar that does not fold.
- [Header](/components/header/): The heading of a group.
- [SearchField](/components/search-field/): In `Search`, with `fullWidth`.
- [PullToRefresh](/components/pull-to-refresh/): Put it around the list below the header, not around the header.
- [IndexRail](/components/index-rail/): Jump to a section of a long page.
