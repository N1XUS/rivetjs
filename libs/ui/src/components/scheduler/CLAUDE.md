# libs/ui/src/components/scheduler

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/scheduler`: the look of `@rivetjs/cdk/scheduler`, with a toolbar of our own. State, layout, dragging, keys and menus are in the cdk (`libs/cdk/scheduler/CLAUDE.md`).

## Markup

```
cdk Scheduler[data-slot=scheduler][data-density]
  div.scheduler__toolbar           ButtonGroup (back, forward), Button (today), h2, Segment (month, week, day)
  the grids of the cdk             with the classes of `classNames`
```

## Invariants

- `variant`, `density` and `classNames` are live and keep the elements.
- `density` also sets how many events lie above each other (`LANES`), on the server too. `visibleLanes` wins.
- `renderHeader` of the app wins over our toolbar; `toolbar={false}` hides ours only.
- Panels and menus open outside of the box: they get their classes from `classNames` as well, and the theme from `portalTheme()`.
- The parts are written out one by one in `classes`: the build has to see each slot by its name.

## Tests

- `libs/ui/tests/scheduler{,-live,-styles,.server}.test.*`, behaviour `libs/cdk/tests/scheduler-*`; pages: ui-docs `scheduler-*`.
