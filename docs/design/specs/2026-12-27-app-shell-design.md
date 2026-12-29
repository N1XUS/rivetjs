# App shell: AppLayout, Sidebar and Navbar as one family

- Mock: `.artifacts/ui-components/shell` (look and motion approved 2026-12-27). It decides look, sizes and motion; this file decides the API and who does what.
- Today: three roots (`AppLayout`, `Sidebar.Provider`, `Navbar`), three phone menus, two resize implementations, four bar heights, two buttons for one menu on a phone, links of a site written twice.
- After: one root, one strip on top, one menu, one width, one mark.

## Shape

```tsx
<AppLayout variant="cards" collapsible="icon">
  <Navbar>
    <Sidebar.Trigger />
    <Navbar.Brand href="/">…</Navbar.Brand>
    <Navbar.Spacer />
    <Button size="sm">Add order</Button>
    <Aside.Trigger />
  </Navbar>
  <Sidebar resizable>
    <Sidebar.Content>…groups, menus, rows as today…</Sidebar.Content>
    <Sidebar.Footer>…</Sidebar.Footer>
  </Sidebar>
  <AppLayout.Page title="Orders">…</AppLayout.Page>
  <Aside resizable>…</Aside>
</AppLayout>
```

- Children in any order, each one optional: CSS grid areas place them. No `sidebar={() => …}` slots.
- State lives in the root, so a button in the strip knows it before the menu is written into the stream.
- `Navbar` outside an `AppLayout` is its own root (a website). Its links are written once: in the bar when wide, in the menu on a phone.
- `Sidebar` needs an `AppLayout` around it; `Navbar` and `Aside` may be missing.

## Root props

| Prop | Values | Note |
| --- | --- | --- |
| `variant` | `plain` `cards` `inset` | live, was `sidebar` / `floating` / `inset` |
| `links` | `side` `top` | live; same `Sidebar.Menu`, its rows stand in the strip; rows without room go to "More" |
| `collapsible` | `icon` `offcanvas` `none` | live; `offcanvas`: glance at the left edge |
| `side` | `left` `right` | side of the menu; the aside takes the other one |
| `open` / `defaultOpen` / `onOpenChange` | boolean, signal, accessor | cookie as today |
| `asideOpen` / `defaultAsideOpen` / `onAsideOpenChange` | same | cookie as today |
| `size` | `sm` `md` | row and strip height |
| `contained`, `scrollMode`, `toggleShortcut`, `asideToggleShortcut`, `reduceMotion`, `navigate`, `useHref`, `labels` | as today | `labels`: menu, open, close, aside, resize, more, back |

- `Sidebar`, `Aside`: `resizable`, `width`, `defaultWidth`, `minWidth`, `maxWidth`, `onWidthChange`, `onWidthChangeEnd`, `storageKey`. One implementation for both. The width goes to a cookie, so the server's first picture has it.
- `Navbar`: `onScroll="stay" | "hide" | "float" | "dock"` (`float`: full width at the top, a card once you read; `dock`: the other way round), `position`, `maxWidth`, `height`, `isMenuOpen`, `navigate`.
- `Navbar.Brand`: `name="always" | "open"` (`open`: icon only, the words come with the menu).

## Parts: old → new

| Today | After |
| --- | --- |
| `AppLayout` slots, `sidebar…` props | children; props on the root, on `Sidebar`, on `Aside` |
| `Sidebar.Provider`, `Sidebar.Inset` | `AppLayout`, `AppLayout.Page` |
| `Sidebar.Rail` | gone: the edge is part of `Sidebar`; press folds, drag resizes when `resizable` |
| `AppLayout.MenuToggle`, `Navbar.MenuToggle` | `Sidebar.Trigger`, in a `Navbar` alone `Navbar.Trigger`: one button for all widths |
| `AppLayout.AsideTrigger` | `Aside.Trigger` |
| `AppLayout.MobileAside`, `asideMobile`, `asideLabel` | gone: `Aside` itself is the sheet on a phone; `<Aside phone="hidden">` leaves it out there (today's default); name by `aria-label` |
| `Navbar.Header` | gone: `Navbar` is the strip |
| `Navbar.Menu`, `Navbar.MenuItem` | gone: `Navbar.Content` and its items |
| `toolbar`, `footer` | `AppLayout.Toolbar`, `AppLayout.Status` |
| `Sidebar.Header`, `Content`, `Footer`, `Separator`, `Input`, `Group*`, `Menu`, `MenuItem`, `MenuButton`, `MenuAction(s)`, `MenuBadge`, `MenuChip`, `MenuSkeleton`, `MenuTrigger`, `MenuIndicator`, `MenuSub*`, `Pages`, `Page` | stay, with their props (`isCurrent`, `defaultExpanded`, `showGuideLines`, `closeMobileOnAction`, `tooltip`, `size`, …) |
| – | `Sidebar.MenuExpand`: the arrow as its own button, for a row that opens a page and has pages below |
| – | `Sidebar.MenuFlyout`: what stands beside an icon; default = name + pages of the row |
| – | `AppLayout.Title`: a page's own heading, rises into the strip on a scroll |
| `useSidebar`, `useAppLayout`, `useNavbar` | `useAppLayout()`; `useNavbar()` for a site; `useSidebarPages()` stays |

No aliases for the old names. `@rivetjs/cdk/sidebar` (port) keeps its own API.

### As built (2026-12-27), where it differs from the tables above

- Widths live on the root: `menuWidth`, `onMenuWidthChange(width, isEnd)`, `asideWidth`, `onAsideWidthChange(width, isEnd)`; the panels take `resizable`, `minWidth`, `maxWidth`. A cookie is always written, `rememberedLayout(source)` reads it in a loader, `rememberedLayoutScript()` in the head of a static page. No `storageKey`.
- `AppLayout phoneOpen` (Signal) for the menu of a phone. `Navbar menuOpen` (Signal) instead of `isMenuOpen`.
- `Navbar whenScrolled="stay | hide | float | dock"` instead of `onScroll` (that name is the DOM event).
- `AppLayout.Title` stands in the `Navbar` (`show="scroll | always"`); `AppLayout.Page` has no `title`.
- `Sidebar.Group atEnd`. `MenuButton tooltip` is gone: the name beside an icon comes by itself, as our `Tooltip`; `AppLayout tooltip={{…}}` hands it props, `false` leaves it out. `MenuSubItem` is `MenuItem` under another name. The trigger has no tooltip of its own.
- Another page: only its new content moves (240 ms, 10 px from the side of its row); the mock also let the old content leave, which a router that swaps at once cannot do. `AppLayout.Page isAnimated={false}` turns it off.
- On a phone the name of the page takes the place of the name of the app as the heading scrolls away (14 to 48 px); the logo stays, an open menu brings the name of the app back.
- `side="right"` on a phone: the menu comes from the right edge, the aside from the left.
- `variant="inset"` scrolls its content by default, so the card ends 8 px above the window as in the mock. Read once at mount.
- Links to the bar and back (2026-12-28): one after another (18 ms), the page pale meanwhile; icons fade, words, counts and arrows glide inside the link; what only the menu has fades where it stood.
- `variant="inset"` on a phone: the panels lie under the page and stand 28 px outside while shut; the page uncovers them.
- Scrollbars of menu, page and aside lie over the content, for a mouse only.
- `Aside`: another heading lets its content arrive; `isAnimated={false}` turns it off.
- `Navbar.Brand` on a phone: a chip behind a long name goes first, then the name is cut.
- Between 768 and 931 px the `Aside` is a card under the bar, without a shade, and the page stays in use.

## Uses sheet

| # | Use | How |
| --- | --- | --- |
| 1 | plain | `<AppLayout><Sidebar>…</Sidebar><AppLayout.Page>…</AppLayout.Page></AppLayout>` |
| 2 | other order, part left out, own element between | no `Navbar`: `Sidebar.Header` holds the brand, `Sidebar.Trigger` stands in the page; own `<div>` between groups |
| 3 | one region redrawn | `<AppLayout.Title>{(page) => <Breadcrumbs>…</Breadcrumbs>}</AppLayout.Title>` |
| 4 | one row drawn differently | children of `Sidebar.MenuButton`; `<Sidebar.MenuFlyout>{(row) => <>{row.defaultChildren()}<Help /></>}</Sidebar.MenuFlyout>` |
| 5 | own icon and words | `<Sidebar.Trigger><Icon icon={Menu} /></Sidebar.Trigger>`, `labels={{ open: "Відкрити меню" }}` |
| 6 | router link | `navigate` / `useHref` on the root, `render` on a row |
| 7 | state outside and deep inside | `open={signal}`, `useAppLayout().isOpen()`, `isPhone()`; widths through `onMenuWidthChange` / `onAsideWidthChange` |
| 8 | app's button runs an action | `useAppLayout()`: `setOpen`, `toggle`, `setAsideOpen`, `toggleAside`, `closeMenu` |
| 9 | class and style while it moves | every part takes `class` / `style`; the script writes transform and opacity on own wrappers, never on the app's element |

## Who does what

- `@rivetjs/cdk/app-shell` (new): `attachAppShell(element, options) → controller`. Parts by `data-shell-*`. Springs, drag of the edge, fingers, glance, flyout, mark, bar on scroll. Knows no size or colour: reads them from the page.
- **At rest CSS holds everything, inline styles are empty.** A change sets the attribute, layout is final at once, the engine plays the way from the old place. So the server's picture, a page without script and the end of every motion are the same.
- One springs-to-frames engine as in the mock: transform and opacity only, played by the browser. Shared pieces from cdk `gestures`, `row-mark`, `flip`.
- Phone and window are one markup, split by container query (768 px, aside 932 px). A closed panel is `visibility: hidden`, so no key reaches it before a script runs.

| Element | Text by | Attributes and style by | App's content in it | Missing |
| --- | --- | --- | --- | --- |
| root | – | ui `data-variant`, `data-open`, `data-aside`; cdk `data-resizing`, `data-moving` | – | – |
| menu, aside, page, strip | app | cdk transform on wrappers while moving | stays | others work alone |
| row | app | ui `aria-current`, cdk flyout wiring | stays | – |
| words of a row | app | cdk opacity | stays | – |
| badge | app | cdk: number shrinks to a dot beside an icon | stays | no dot |
| marks (current, hover) | – | cdk, `aria-hidden` | none, a shape | plain grey on the row (also before the script) |
| title in the strip | ui, from `title` | cdk transform, opacity | stays | strip without a name |
| flyout | app rows, moved, not copied twice | cdk place, open | stays | `Tooltip` with the name (`onName`) |
| edge | – | ui `role="separator"` + values, cdk place | none | not resizable |
| "More" | `labels.more` | cdk: which rows are in it, and copies of them when it opens (a press on a copy presses its row) | – | rows are cut off, so always there with `links="top"` |

## Change table

Rows of `.artifacts/ui-components/shell/TABLE.md` hold, with these newer ones:

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Edge dragged, icons ↔ widest | icons | below 176 px (cards 192) words fade, tree folds, mark slides to the parent, all by the edge's place | the same way back | 1:1 | turns back in the hand |
| Edge let go between | – | – | – | spring from the release speed to the nearer side, old width remembered | caught again |
| Icons → hidden | page's own contents | strip of icons leaves in one piece | page makes room | one spring | same |
| Hover → current row | – | grey fades where it was, 220 (90 when the mark travels) | grey on the new row 180 | together | same |
| Phone menu open / closed | trigger, brand | page's name and buttons under the panel | panel from the edge, page dims | release speed | caught by the finger |
| Site bar, `hide` | – | strip goes up with the finger, settles by half | the same way | 1:1, settle 260 | end bounce moves nothing |
| Site bar, `float` / `dock` | links, brand | hairline | card, corners, gap | one spring at 8 / 32 px of scroll | same |
| Loading → rows | row heights | grey bars | words | rows from the top | – |
| Deleted row | neighbours glide | row shrinks away | – | list motion of ui | same |
| First picture, reduced motion | – | – | complete, at once | – | – |

## Sizes and scripts

- No script before the first touch, as today. Engine: own chunk, fetched when idle, run on the first pointer, key or scroll that needs it. A press before it has arrived waits for it up to 200 ms after the first touch, then changes the state without motion (2026-12-27: without the wait the first tap on a phone always jumped).
- Mock engine: 20.4 KB gzip unminified with its demo content; its styles 7.8 KB. Goal: engine ≤ 15 KB gzip, KB before input of the examples not above today. Today's numbers are written down before the first line of code.
- 0 frames per second at rest. Pulling the edge with the processor 4× slower: no more than 1 late frame in 100.

## Checks

- Behaviour under today's tests stays: cookies, shortcuts, Escape and focus return, scroll lock, cold drag that ends before the code arrives, RTL, container frames, zero-script hide on scroll. Tests that name removed parts are rewritten, none dropped without a line why.
- Mock's own checks move to tests: nesting corners, no jumps while the edge or the look changes, marks never overlap, nothing of a hidden menu visible, end marks on one line.
- Built page against mock in every look, light and dark, 320 to 1200 px; iPhone simulator for every gesture.
- Today's 58 examples (21 sidebar, 15 navbar, 18 app layout, 4 showcases) all move over; the seven apps of the mock become examples.

## Fixed on the way

- Pages of a branch cannot be reached while the menu is icons.
- `Sidebar` item that opens ignores its own `render`; words fixed in English.
- Badge disappears in icons.

- As built, 2026-12-27, found by the rewritten tests: a pulled width was lost at the next change of the root (now kept until the app asks for another width); a fold pressed three times stood still (a binding read `controlledValue`, which skips the signal while a value is pending: bindings read `state.value()`); "More" had no pages; a whole pull before the code came was lost; counts, chips, buttons and names overlapped. The ui sidebar imports its pages from `@rivetjs/cdk/sidebar/pages`, never from the index.
- As built, 2026-12-28, found in Safari and on touch screens: buttons of a row that always stand there go with the row (`data-shell-fade="hover"` waits for a pointer, else like `ends`), all ends of a row stop together; `dir` changed on an open page is taken at once; a finger keeps the menu when the shell tells its size (`stage.isHeld`); `Navbar.Brand name="open"` shows its name on the open menu of a phone too; chips end where counts end.

## Decisions

- Slots become children: `AppLayout` has about 35 props today, half of them only pass things on to a region.
- `side="right"` mirrors the mock (not drawn there). RTL mirrors too.
- Fingers on a phone: menu from the edge the menu stands on, aside from the other; neither starts inside something that scrolls sideways.
- Folders are cut as in `rivet-component-architecture` "Files and comments" from the start.

## Order

1. Numbers of today, then cdk engine with tests on a plain page.
2. ui parts and styles, compared with the mock.
3. Examples, docs pages, cdk page (no starter template uses the shell).
4. Films, Safari, corners, sizes; then the old code goes.
