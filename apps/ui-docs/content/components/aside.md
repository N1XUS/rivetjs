---
title: Aside
description: "The panel on the other side of an app layout: details, comments, settings. A sheet on phones."
template: reference
status: experimental
related: [components/app-layout, components/sidebar, components/sheet]
---

`Aside` is the panel across from the menu of an [AppLayout](/components/app-layout/): details of what is chosen, comments, settings. It stands beside the page, hangs over it as a card on a tablet, and slides in from the edge of a phone.

## Usage

```tsx
import { Aside } from "@rivetjs/ui/aside";
```

::example{id=app-layout-aside}

## Anatomy

```tsx
<AppLayout>
  <Navbar>
    <Navbar.Spacer />
    <Aside.Trigger />
  </Navbar>
  <AppLayout.Page>…</AppLayout.Page>
  <Aside aria-label="Order details">…</Aside>
</AppLayout>
```

`Aside.Trigger` opens and shuts it from anywhere in the layout. Without children it draws an icon that shows the state.

## Examples

### Details of what is chosen

Give the content a heading. When it names something else, the new content arrives piece by piece; numbers that change under the same heading stay calm. `isAnimated={false}` turns that off. The [first example](#usage) does it.

### On a phone

A finger pulls the sheet in and out. With `variant="inset"` the page moves aside instead and uncovers the panel below it. `phone="hidden"` leaves it out on small screens, its button too.

::example{id=app-layout-mobile-sheet}

::example{id=aside-not-on-phones}

### Keyboard shortcut

`asideToggleShortcut` on `AppLayout` gives the panel a key. It has none by default.

::example{id=app-layout-aside-shortcut}

### Resizable and controlled

`resizable`, `minWidth` and `maxWidth` are props of `Aside`; the width and the open state live on the layout: `asideWidth`, `onAsideWidthChange`, `asideOpen`, `onAsideOpenChange`. See [Resizable](/components/app-layout/#resizable) and [Controlled](/components/app-layout/#controlled).

## Customization

### Your own content

`class="p-0"` takes our room away, so that a part of yours reaches the edges.

::example{id=aside-custom-piece}

### Your own look

::example{id=app-layout-custom-styles}

### Tailwind CSS

```tsx
<Aside class="p-0">…</Aside>
```

### Global CSS

```css
@layer components {
  .app-layout {
    --shell-aside-width: 320px;
  }
}
```

## Styling Reference

- Classes: `app-layout__aside`, `app-layout__aside-inner`, `app-layout__aside-ground`, `app-layout__trigger`.
- On the layout: `data-aside` beside the page, `data-phone-aside` over it.
- `--shell-aside-width`: `272px`, set by `asideWidth`.

## API Reference

See the [full module API](/api/rivetjs/ui/aside/) for every export.

::api{symbol="@rivetjs/ui/aside#AsideRootProps"}

## Accessibility

- A `complementary` landmark. Its name is the word "Details" (`labels.aside` of the layout); give it an `aria-label` that says what is in it.
- `Aside.Trigger` has `aria-expanded` and `aria-controls`.
- A shut panel cannot be reached by keys. On a phone the open one keeps the focus until :kbd[Escape] or a press beside it.

## Related Components

- [AppLayout](/components/app-layout/): the frame around it.
- [Sheet](/components/sheet/): a panel that belongs to a button, not to the frame.
