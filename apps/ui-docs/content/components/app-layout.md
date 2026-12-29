---
title: AppLayout
description: "AppLayout: the frame of an app. Bar, menu, page and details panel in one root that moves as one piece."
template: reference
status: experimental
related: [components/sidebar, components/navbar, components/aside]
---

`AppLayout` is the frame of an app. It holds a [Navbar](/components/navbar/), a [Sidebar](/components/sidebar/), the page and an [Aside](/components/aside/), each where you write it and none of them required. They share one state, so opening the menu moves the bar, the page and the brand together. The motion comes from [App shell](site:cdk/foundations/app-shell/) and is fetched at the first touch.

## Usage

```tsx
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
```

::example{id=app-layout-usage}

## Anatomy

```tsx
<AppLayout>
  <Navbar>
    <Sidebar.Trigger />
    <Navbar.Brand href="/">
      <Icon icon={Anchor} />
      <span>Harbour</span>
    </Navbar.Brand>
    <AppLayout.Title>Orders</AppLayout.Title>
    <Navbar.Spacer />
    <Aside.Trigger />
  </Navbar>
  <Sidebar>
    <Sidebar.Content>…</Sidebar.Content>
  </Sidebar>
  <AppLayout.Toolbar>…</AppLayout.Toolbar>
  <AppLayout.Page>…</AppLayout.Page>
  <AppLayout.Status>…</AppLayout.Status>
  <Aside>…</Aside>
</AppLayout>
```

- `AppLayout.Page` is the `main` landmark and the only part that changes from address to address. New content arrives from the side its row in the menu lies on; `isAnimated={false}` leaves that to your app.
- `AppLayout.Toolbar` and `AppLayout.Status` are rows above and below the page that stay while it scrolls.
- `AppLayout.Title` stands in the `Navbar`. It rises into the bar once the heading of the page has scrolled away; `show="always"` keeps it there. On a phone there is room for one name: it takes the place of the name of the app, whose logo stays. On wide screens an arrow joins it to the name of the app while the menu is closed. With `links="top"` it is left out there unless you set `show="always"`: the links already tell which page is open.

## Examples

### Collapsible

`collapsible="icon"`, the default, leaves the icons of a shut menu. A name comes out beside the icon under the pointer, and a row with pages opens them there. The name is our [Tooltip](/components/tooltip/): `tooltip={{ class: "…", showArrow: true, offset: 16 }}` hands it props, `tooltip={false}` leaves it out.

::example{id=app-layout-collapsible}

### Off-canvas

With `collapsible="offcanvas"` a shut menu is gone. Move the pointer to the edge of the window for a look at it.

::example{id=app-layout-offcanvas}

### Links on top

With `links="top"` the same menu stands in the bar. Pages of a link open below it, links without room go into "More". There is nothing to open or shut then, so `Sidebar.Trigger` shows only on a phone, where the menu is the usual panel. Change `links` at run time and the links fly up one after another.

::example{id=app-layout-links-on-top}

### Inset

`variant="inset"` puts the page on a card. The content scrolls inside the card, so all four corners stay in sight. `scrollMode="page"` scrolls the document instead.

::example{id=app-layout-inset}

### Floating

`variant="cards"` lets the bar, the menu and the aside float as cards.

::example{id=app-layout-floating}

### Inset dashboard

::example{id=app-layout-inset-dashboard}

### Docs site

::example{id=app-layout-docs-site}

### With breadcrumbs

::example{id=app-layout-breadcrumbs}

### Content scroll mode

`scrollMode="page"`, the default except with `variant="inset"`, scrolls the document. `"content"` keeps the frame as tall as the window and scrolls the page inside it.

For a mouse the menu, the page and the aside show a scrollbar over their content while the pointer moves there: it takes no room and can be pulled. A finger, and a page without scripts, keep the scrollbar of the browser.

::example{id=app-layout-scroll-content}

### Contained layout

`contained` keeps everything inside the box of the layout instead of the window. Give it a height, for example `class="h-[820px]"`. The [AI chat showcase](/showcase/chat/) lives in such a box.

### Resizable

`resizable` on `Sidebar` or `Aside` lets people pull the edge. Everything follows the hand; let go near the icons and the menu folds. Keys on the focused edge: :kbd[ArrowLeft] and :kbd[ArrowRight] 16 px, with :kbd[Shift] 64 px, :kbd[Home] and :kbd[End] to the limits, :kbd[Enter] folds. A double click brings the usual width back.

::example{id=app-layout-resizable}

### Persisted sizes

The layout writes four cookies: `sidebar_state`, `aside_state`, `sidebar_width` and `aside_width`. `rememberedLayoutScript()` in the head of the page puts the panels back before the first picture, on a static site too.

A server that renders every request can read them itself, which needs no script:

```tsx
export const loader = load(({ cookies }: RequestEvent) => ({ layout: rememberedLayout(cookies) }));

export default function Page({ data }: PageProps<{ layout: RememberedLayout }, {}>) {
  return <AppLayout {...data.layout}>…</AppLayout>;
}
```

Neither is meant for a layout whose `open` you keep yourself.

::example{id=app-layout-persisted}

### Toolbar and footer

::example{id=app-layout-toolbar-footer}

### Controlled

`open` and `asideOpen` take a value, an accessor or a two-way signal. `phoneOpen` is a signal of its own for the menu that lies over the page. `useAppLayout()` reads and moves the layout from any component inside it. Where a panel lies over the page (the aside below 932 px, the menu below 768 px) use `Aside.Trigger` and `Sidebar.Trigger`: they stay in sight beside the open panel, and the server does not know the width of the screen, so words like "Hide details" would be wrong there until the first touch.

::example{id=app-layout-controlled}

### Client-side routing

With `@rivetjs/router` links already change the page without loading the document. Pass `navigate`, and `useHref` if you need it, only for another router.

::example{id=app-layout-routing}

### Complex

::example{id=app-layout-complex}

## Customization

### Your own look

::example{id=app-layout-custom-styles}

### Your own content

The page, the menu and the aside take any element. See [Aside](/components/aside/#your-own-content) and [Sidebar](/components/sidebar/#your-own-content).

::example{id=aside-custom-piece}

### Tailwind CSS

Every part takes `class`. Sizes are variables on the root:

```tsx
<AppLayout class="[--shell-bar:64px] [--shell-row:40px]">…</AppLayout>
```

### Global CSS

```css
@layer components {
  .app-layout {
    --shell-ground: var(--surface-secondary);
    --shell-frame: 16px;
  }
}
```

### Words

`labels` replaces our words, all of them or some:

| Label         | Default                  |
| ------------- | ------------------------ |
| `menu`        | `"Main"`                 |
| `menuButton`  | `"Menu"`                 |
| `aside`       | `"Details"`              |
| `asideButton` | `"Details panel"`        |
| `resizeMenu`  | `"Resize menu"`          |
| `resizeAside` | `"Resize details panel"` |
| `more`        | `"More"`                 |
| `expand`      | `"Show pages"`           |

## Decisions

- Widths belong to the layout, not to the window: below 768 px the menu lies over the page, below 932 px the aside does. A layout in a narrow card behaves like one on a phone.
- Between 768 and 932 px the aside is a card over the page, and the page stays in use. On a phone an open panel takes the page until it is shut.
- `onOpenChange` and the cookies tell about the panels beside the page. A menu that lies over the page of a phone always starts shut.
- Nothing runs before the first touch. A press that comes before the script changes the layout at once, without a way.

## Styling Reference

### CSS Variables

| Variable              | Default                                                | What                                       |
| --------------------- | ------------------------------------------------------ | ------------------------------------------ |
| `--shell-bar`         | `56px`, `48px` with `sm`                               | Height of the bar                          |
| `--shell-row`         | `36px`, `32px` with `sm`                               | Height of a row, `44px` on a phone         |
| `--shell-menu-width`  | `240px`                                                | Width of the open menu, set by `menuWidth` |
| `--shell-aside-width` | `272px`                                                | Width of the aside, set by `asideWidth`    |
| `--shell-ground`      | `var(--background)`, `var(--surface)` with `contained` | Colour under the bar and the menu          |
| `--shell-frame`       | `28px`                                                 | Corner that everything inside nests into   |

### Data Attributes

On the root: `data-variant`, `data-links`, `data-collapsible`, `data-side`, `data-size`, `data-scroll`, `data-open`, `data-aside`, `data-phone-open`, `data-phone-aside`, and `data-read` once the page has scrolled.

### CSS Classes

`app-layout`, `app-layout__page`, `app-layout__toolbar`, `app-layout__status`, `app-layout__title`, `app-layout__aside`, `app-layout__trigger`, `app-layout__edge`, `app-layout__scrollbar`, `app-layout__flyout`.

## API Reference

See the [full module API](/api/rivetjs/ui/app-layout/) for every export.

::api{symbol="@rivetjs/ui/app-layout#AppLayoutRootProps"}

### AppLayout.Title

::api{symbol="@rivetjs/ui/app-layout#AppLayoutTitleProps"}

### useAppLayout

::api{symbol="@rivetjs/ui/app-layout#AppLayoutControls"}

## Accessibility

- Landmarks: `header`, the `nav` of the menu, `main`, `aside`.
- :kbd[Mod+B] opens and shuts the menu (`toggleShortcut`); `asideToggleShortcut` gives the aside a key of its own.
- A panel over the page of a phone keeps the focus, :kbd[Escape] shuts it and the focus goes back to its button.
- With reduced motion, or `reduceMotion`, parts take their places at once.

## Related Components

- [Sidebar](/components/sidebar/): the menu and its rows.
- [Navbar](/components/navbar/): the bar, also alone on a website.
- [Aside](/components/aside/): the panel on the other side.
