---
title: Navbar
description: "The bar at the top of a site or an app: brand, links, actions. It stays, hides, floats or docks on scroll."
template: reference
status: experimental
related: [components/app-layout, components/sidebar, components/link, components/dropdown]
---

`Navbar` is the bar at the top. Alone it makes a whole header for a website, with its links in a panel on phones. Inside an [AppLayout](/components/app-layout/) it is the strip above the menu and the page, and moves with them.

## Usage

```tsx
import { Navbar } from "@rivetjs/ui/navbar";
```

::example{id=navbar-basic}

## Anatomy

```tsx
<Navbar aria-label="Main">
  <Navbar.Trigger />
  <Navbar.Brand href="/">
    <Logo />
    <span>Harbour</span>
  </Navbar.Brand>
  <Navbar.Content>
    <Navbar.Item href="/menu" isCurrent>
      Menu
    </Navbar.Item>
    <Navbar.Item href="/visit">Visit</Navbar.Item>
  </Navbar.Content>
  <Navbar.Spacer />
  <Navbar.Label>Open until 18:00</Navbar.Label>
  <Navbar.Separator />
  <Button>Order</Button>
</Navbar>
```

- The links in `Navbar.Content` are written once. In a window they stand in the bar, on a phone they lie in the panel that `Navbar.Trigger` opens. Links without room move into "More".
- `Navbar.Spacer` takes the free room.
- `Navbar.Trigger` is seen on phones only.

## Examples

### On scroll

`whenScrolled` says what the bar does while the page scrolls:

| Value     | What happens                                                            |
| --------- | ----------------------------------------------------------------------- |
| `"stay"`  | It stays where it is. The default.                                      |
| `"hide"`  | It goes out with the page on the way down and comes back on the way up. |
| `"float"` | It comes off the edge and becomes a card.                               |
| `"dock"`  | It starts as a card and docks at the edge.                              |

::example{id=navbar-hide-on-scroll}

### Positioning

`position="static"` lets the bar scroll away with the page.

::example{id=navbar-positioning}

### With menu

::example{id=navbar-with-menu}

### Responsive mobile menu

::example{id=navbar-responsive-mobile-menu}

### Menu toggle

The icon of `Navbar.Trigger` turns from three lines into a cross. Children replace it.

::example{id=navbar-menu-toggle}

### Logo

The icon in `Navbar.Brand` takes the accent colour. A class on it, such as `text-current`, wins.

With `name="open"` on `Navbar.Brand` a phone shows the logo alone, and its name comes with the open menu. The hidden name takes no room, so breadcrumbs or a search field start right after the logo. When a name and a chip after it do not fit on a phone, the chip goes first; only then is the name cut.

### Compact

::example{id=navbar-compact}

### Compact density

::example{id=navbar-compact-density}

### Client-side routing

With `@rivetjs/router` nothing is needed. For another router wrap the app in the cdk `RouterProvider` once:

::example{id=navbar-routing-provider}

or give one bar its own `navigate`:

::example{id=navbar-routing-navigate}

### External links and force reload

::example{id=navbar-external-links}

### Programmatic control

`menuOpen` takes a `Signal<boolean>` for the menu of a phone. Inside the bar `useNavbar()` returns `{ isMenuOpen, setMenuOpen }`.

::example{id=navbar-programmatic-control}

### Dashboard

::example{id=navbar-dashboard}

### With dropdowns

::example{id=navbar-with-dropdowns}

### Docs site

::example{id=navbar-docs-site}

## Customization

### Your own content

::example{id=navbar-custom-piece}

### Your own look

A bar takes its colours from the theme. Set the theme variables on an element around it, and the bar, its ground and its phone menu all follow.

::example{id=navbar-custom-styles}

### Tailwind CSS

```tsx
<Navbar height="72px" maxWidth="xl" class="px-6">
  …
</Navbar>
```

### Global CSS

```css
@layer components {
  .navbar__brand {
    @apply font-semibold tracking-tight;
  }
}
```

| Variable                  | Default                         | What                                  |
| ------------------------- | ------------------------------- | ------------------------------------- |
| `--shell-bar`             | `56px`, `48px` with `size="sm"` | Height, set by `height`               |
| `--duration-morph-burger` | `240ms`                         | Lines into a cross, `0s` turns it off |

## Decisions

- Inside an `AppLayout` the size, look, router and words come from the layout. `size`, `height`, `variant`, `menuOpen`, `navigate`, `useHref` and `labels` count only for a bar that stands alone.
- A bar that hides follows the finger, ignores the bounce at the end of the page, and shows itself when the focus moves into it.
- Nothing runs before the first touch. A bar with `whenScrolled` other than `stay` listens for the first scroll once the page is quiet, and fetches its code then.

## Styling Reference

- Classes: `navbar`, `navbar__brand`, `navbar__content`, `navbar__label`, `navbar__separator`, `navbar__spacer`. A link is a row of the menu: `sidebar__menu-button`.
- On the bar: `data-when-scrolled`, `data-position`, `data-max-width`. On its root: `data-phone-open`, and `data-read` once the page has scrolled.

## API Reference

See the [full module API](/api/rivetjs/ui/navbar/) for every export.

::api{symbol="@rivetjs/ui/navbar#NavbarRootProps"}

### Navbar.Brand

::api{symbol="@rivetjs/ui/navbar#NavbarBrandProps"}

### Navbar.Item

::api{symbol="@rivetjs/ui/navbar#NavbarItemProps"}

## Accessibility

- The bar is a `header`, the links a `nav`. `isCurrent` sets `aria-current="page"`.
- `Navbar.Trigger` has `aria-expanded` and `aria-controls`. The open menu keeps the focus and locks the page, :kbd[Escape] shuts it and gives the focus back.
- With reduced motion the bar and the menu change at once.

## Related Components

- [AppLayout](/components/app-layout/): the bar together with a menu and a page.
- [Sidebar](/components/sidebar/): rows, trees, badges for the menu.
- [Dropdown](/components/dropdown/): menus under a button of the bar.
