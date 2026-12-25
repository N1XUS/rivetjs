# @rivetjs/cdk/relative-time
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

"3 minutes ago" with `Intl.RelativeTimeFormat`, kept current by one timer per page. ui: `RelativeTime`.

## Layout
- `index.tsx` - exports; `format.ts` - pure; `follow.ts` - browser timer (`.ts`: a `.tsx` module may not read `document` in a plain function, RV2001)

## Entry points
- `relativeTimeOf(date, now, options)` → `{ value, unit, changesIn }`; `formatRelativeTime(date, now, options)`: pure, server + browser
- `followRelativeTime(date, onChange, options)` → stop: browser only; `options.now` = server clock (a browser clock behind it is corrected)

## Rules / invariants
- Never `Date.now()` in render: callers pass `now`
- `changesIn` is exact: same text 1 ms before, other text at it (tested for every unit, both directions)
- One `setTimeout` for the nearest change, none in a hidden tab, capped at 2^31 − 1 ms
- "yesterday" only with `timeZone` (calendar days); else 24 h days, "1 day ago"

## Commands
- `npx vitest run --project cdk libs/cdk/tests/relative-time.test.ts`; docs `apps/cdk-docs/content/foundations/relative-time.md`
