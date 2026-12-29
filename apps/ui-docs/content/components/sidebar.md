---
title: Sidebar
description: "The menu of an app: links, trees of pages, badges, actions. Folds to icons or away, a panel on phones."
template: reference
status: experimental
related: [components/app-layout, components/navbar, components/aside]
---

`Sidebar` is the menu of an [AppLayout](/components/app-layout/): links, trees of pages, badges, actions and a person at the foot. It folds to its icons or goes away, and on a phone it slides in from the edge. The layout around it holds its state.

## Usage

```tsx
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Sidebar } from "@rivetjs/ui/sidebar";
```

::example{id=sidebar-basic}

## Anatomy

```tsx
<AppLayout>
  <Navbar>
    <Sidebar.Trigger />
  </Navbar>
  <Sidebar>
    <Sidebar.Header>…</Sidebar.Header>
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
        <Sidebar.GroupAction aria-label="Add">…</Sidebar.GroupAction>
        <Sidebar.Menu>
          <Sidebar.MenuItem defaultExpanded>
            <Sidebar.MenuButton href="/customers">
              <Icon icon={Users} size={16} />
              <span>Customers</span>
            </Sidebar.MenuButton>
            <Sidebar.MenuBadge>12</Sidebar.MenuBadge>
            <Sidebar.MenuExpand />
            <Sidebar.MenuSub>
              <Sidebar.MenuSubItem>
                <Sidebar.MenuSubButton href="/customers/cafes">Cafes</Sidebar.MenuSubButton>
              </Sidebar.MenuSubItem>
            </Sidebar.MenuSub>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.Group>
      <Sidebar.Group atEnd>…</Sidebar.Group>
    </Sidebar.Content>
    <Sidebar.Footer>…</Sidebar.Footer>
  </Sidebar>
  <AppLayout.Page>…</AppLayout.Page>
</AppLayout>
```

Text beside the icon belongs in a `span`: it fades while the menu folds.

## Examples

### Groups

`atEnd` pushes a group to the lower end of the menu. `whenNarrow="hide"` fades it away when the menu becomes a strip of icons, for rows that say nothing without words. Put such a group last.

::example{id=sidebar-groups}

### Collapsible groups (tree)

An item with `defaultExpanded`, `isExpanded` or `expandable` can fold its `Sidebar.MenuSub`. Two kinds of rows open it:

- `Sidebar.MenuTrigger`: the whole row folds and unfolds, it leads nowhere.
- `Sidebar.MenuButton` with an `href` and `Sidebar.MenuExpand` beside it: the row goes to a page, the arrow shows the pages below it.

Trees may be as deep as you like. `showGuideLines` on `Sidebar.Menu` draws the lines always, under the pointer (`"hover"`) or never.

::example{id=sidebar-collapsible-groups}

### One open at a time

`isExpanded` and `onExpandedChange` hand the state of a row to you.

::example{id=sidebar-one-open}

### Badges, actions and chips

`showOnHover` keeps an action away until the pointer or the focus is on the row; it then takes the place of the badge. Use `Sidebar.MenuBadge` for a count and `Sidebar.MenuChip` for a word such as "New". In a menu of icons a badge becomes a dot, a chip is hidden.

::example{id=sidebar-submenu}

### Menu button sizes and outline

::example{id=sidebar-menu-buttons}

### Icon only

With `collapsible="icon"` on the layout a shut menu keeps its icons. The name comes out beside an icon under the pointer as a [Tooltip](/components/tooltip/) (`tooltip` on the layout takes its props), and a row with pages opens them there. Your own content for that place goes into `Sidebar.MenuFlyout`.

::example{id=sidebar-icon}

### Looks

`variant` of the layout: `"plain"` with hairlines, `"cards"` that float, `"inset"` with the page on a card.

::example{id=sidebar-variants}

### Right side

::example{id=sidebar-right}

### Resizable

::example{id=sidebar-resizable}

### Pages

`Sidebar.Pages` shows one `Sidebar.Page` at a time and slides between them. `useSidebarPages()` inside returns `{ activeValue, setActiveValue, activeIndex, order }`.

::example{id=sidebar-pages}

### Loading skeleton

::example{id=sidebar-skeleton}

### Controlled

`open` holds the menu beside the page, `phoneOpen` the menu that lies over the page below 768 px. They are two states: an open sidebar on a desktop must not cover the page of a phone. `useAppLayout().toggle()` turns the one on the screen.

::example{id=sidebar-controlled}

### Keyboard shortcut

`toggleShortcut` of the layout is `"mod+b"`; `false` turns it off.

::example{id=sidebar-shortcut}

### Reduced motion

::example{id=sidebar-reduced-motion}

### Client-side routing

`isCurrent` marks the page people are on. `forceReload` loads the document anew.

::example{id=sidebar-routing}

### Contained in a panel

::example{id=sidebar-contained}

### Compact with user menu

::example{id=sidebar-compact-user}

### Meeting notes

::example{id=sidebar-meeting-notes}

### Agent hub

::example{id=sidebar-agent-hub}

### Agent workspace

::example{id=sidebar-agent-workspace}

### Complex app shell

::example{id=sidebar-app-shell}

## Customization

### Your own content

Header, content and footer take any element. `Sidebar.Group whenNarrow="hide"` fades a group away when the menu becomes a strip of icons, for what says nothing without words. `isDisabled` takes a row out of use.

::example{id=sidebar-custom-piece}

### Your own look

::example{id=app-layout-custom-styles}

### Tailwind CSS

```tsx
<Sidebar.MenuButton class="data-[active]:bg-accent-soft">…</Sidebar.MenuButton>
```

### Global CSS

```css
@layer components {
  .sidebar__menu-button {
    @apply font-medium;
  }
}
```

## Decisions

- A `Sidebar` needs an `AppLayout` around it: the two share one state, one bar and one motion.
- A press on a row shuts the menu of a phone. A row that opens a dropdown or a popover leaves it open. `closeMobileOnAction` decides it by hand.
- One mark glides to the current row and another one follows the pointer. They never lie on each other.
- External links open in a new tab unless you give a `target`.

## Styling Reference

- Classes: `sidebar`, `sidebar__header`, `sidebar__content`, `sidebar__footer`, `sidebar__group`, `sidebar__group-label`, `sidebar__group-action`, `sidebar__menu`, `sidebar__menu-item`, `sidebar__menu-button`, `sidebar__menu-indicator`, `sidebar__menu-expand`, `sidebar__menu-badge`, `sidebar__menu-chip`, `sidebar__menu-action`, `sidebar__menu-actions`, `sidebar__menu-sub`, `sidebar__menu-flyout`, `sidebar__menu-skeleton`, `sidebar__separator`, `sidebar__input`, `sidebar__pages`, `sidebar__page`.
- On a row: `data-size`, `data-variant`, `data-active`, `aria-current`. On an item: `data-open`.
- Sizes and colours: the variables of [AppLayout](/components/app-layout/#css-variables).

## API Reference

See the [full module API](/api/rivetjs/ui/sidebar/) for every export.

### Sidebar

::api{symbol="@rivetjs/ui/sidebar#SidebarRootProps"}

### Sidebar.MenuButton

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuButtonProps"}

### Sidebar.MenuItem

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuItemProps"}

### Sidebar.Menu

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuProps"}

### Sidebar.Group

::api{symbol="@rivetjs/ui/sidebar#SidebarGroupProps"}

### Sidebar.MenuBadge

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuBadgeProps"}

### Sidebar.MenuChip

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuChipProps"}

### Sidebar.MenuAction

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuActionProps"}

### Sidebar.MenuSkeleton

::api{symbol="@rivetjs/ui/sidebar#SidebarMenuSkeletonProps"}

## Accessibility

- The menu is a `nav` with lists of links, not a `tree`: :kbd[Tab] goes from row to row, :kbd[Enter] and :kbd[Space] fold and unfold.
- `Sidebar.Trigger`, `Sidebar.MenuTrigger` and `Sidebar.MenuExpand` have `aria-expanded` and `aria-controls`.
- In a menu of icons the names are still read out.
- On a phone the open menu keeps the focus; :kbd[Escape] shuts it and gives the focus back to its button.

## Related Components

- [AppLayout](/components/app-layout/): state, looks, widths, shortcut.
- [Navbar](/components/navbar/): the bar above it.
- [Aside](/components/aside/): the panel on the other side.
