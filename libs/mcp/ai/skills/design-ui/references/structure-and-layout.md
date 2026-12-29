# Structure and app layouts

## Organize around the task

Identify what users repeatedly do, what they need to compare, and what they must know before acting. Order content by that sequence. Separate global navigation, page navigation, local controls, and the main content; a row of tabs should not silently replace route navigation.

Before selecting components, name the regions: app navigation, page heading/actions, filters, main content, contextual detail, feedback. Decide which are essential and which are optional. A simple form does not need an app shell; a multi-area workspace usually benefits from stable navigation.

| User task | Layout direction | Rivet building blocks |
| --- | --- | --- |
| Move between persistent app areas | Sidebar + page heading/content | `AppLayout`, `Sidebar`, optional `Navbar` |
| A few top-level areas, public site, lightweight app | Top navigation + normal page flow | `Navbar`, semantic `main`/sections |
| Read/edit one object | Bounded content column; related sections and local actions | `Typography`, `Form`, `Fieldset`, optional `Card`/`Surface` |
| Scan, compare, and act on many objects | Filters/toolbar + collection + pagination; contextual detail | `SearchField`, `Toolbar`, `Table`/`DataGrid`, `Pagination` |
| Work through a queue | Master list + selected item + optional context panel | `AppLayout` aside, `Resizable`, collections, conversation primitives |
| Complete ordered stages | Visible progress + focused current step | `Stepper` when its navigation/validation model fits |

These are selection directions, not interchangeable APIs. Verify component exports/parts using [implementation lookup](rivet-implementation.md).

## Use the app shell's capabilities deliberately

`@rivetjs/ui/app-layout` is the whole frame of an app. Its regions are its children, each optional: `Navbar`, `Sidebar`, `AppLayout.Toolbar`, `AppLayout.Page`, `AppLayout.Status`, `Aside`. They share one state and move as one piece. Do not recreate a shell's focus and mobile behavior from styled divs when this component fits.

- Choose `collapsible="icon"` only if icons remain comprehensible; choose `"offcanvas"` when full labels are essential. Preserve useful navigation labels.
- `variant` sets the look (`plain`, `cards`, `inset`), `links="top"` puts the links of the menu into the bar. Keep one look for the whole app.
- Use the aside for information about the current selection, not another global navigation tree. On phones it is a sheet; `<Aside phone="hidden">` requires another accessible path if the information is necessary.
- `Sidebar.Trigger` opens the menu on every width, `Aside.Trigger` the aside; put both into the `Navbar`. A `Navbar` without an `AppLayout` has its own `Navbar.Trigger`.
- A row of the menu does one thing: `Sidebar.MenuButton` goes to a page, `Sidebar.MenuTrigger` folds. A page that has pages below it is a `MenuButton` with a `Sidebar.MenuExpand` beside it.
- Use `resizable` on `Sidebar` / `Aside` when users benefit from varying the widths. Set usable minimum sizes and verify keyboard resizing. `rememberedLayout(cookies)` in a loader (server) or `rememberedLayoutScript()` in `head.scripts` (static site) brings widths and open panels back.
- `scrollMode="page"` is ordinary document scrolling with sticky chrome. `"content"` fixes the shell to the viewport and scrolls the main region. Select an intentional scroll owner; test how long lists, composers, toolbars and detail panels behave together.

`AppLayout.Page` renders the main landmark. Avoid nesting another `main` inside it.

## Responsive behavior is a task decision

Define what stacks, collapses, hides, or becomes a separate view. Do not merely scale down desktop columns.

- Keep the main task reachable first. Move secondary details behind a visible trigger; keep essential data available.
- A master/detail workspace can become list → detail navigation on mobile, with a clear back path and preserved list selection/filter/scroll position.
- Wide tables may keep horizontal scrolling for comparisons. If switching to cards, preserve the labels, key values, sorting/filtering and row actions; do not silently remove functionality.
- Preserve source order that makes sense for reading and keyboard navigation. CSS reordering should not create a different focus sequence.
- Define how page actions wrap, whether a composer/save action stays reachable, and whether a sticky element obscures content, focus, or the mobile keyboard.
- Use content-driven breakpoints. Test at a narrow width around 320–375 CSS px, a middle width where columns begin to collide, and a wide width. Check zoom, long translated labels and touch interaction.

Use `min-w-0`/`min-h-0` on flex/grid children that need to shrink, bounded widths for reading, and overflow only on the region that owns it. Avoid hard-coded screen heights and three nested scrolling containers by default.

## Example decision: support workspace

For triaging tickets while replying, use a compact ticket queue, a dominant conversation, and an optional customer aside. Global navigation remains stable. A page toolbar holds assignment/priority controls; the reply composer owns the main send action. Use neutral surfaces and the customer's accent for selection/action, with text labels for priority.

On narrow screens, show queue and conversation as separate reachable views; customer context can use an aside sheet. Preserve the selected ticket and draft when changing views. Test a long thread, a long customer name, empty queue, failed send, and the keyboard opening over the composer. This is a decision example, not a fixed layout for every app.
