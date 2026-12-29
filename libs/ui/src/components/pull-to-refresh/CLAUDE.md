# libs/ui/src/components/pull-to-refresh

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/pull-to-refresh`: a list that loads again when it is pulled down. Behaviour = `attachPullToRefresh` of `@rivetjs/cdk/pull-to-refresh`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                    | What                                                                     |
| ----------------------- | ------------------------------------------------------------------------ |
| `pull-to-refresh.tsx`   | `PullToRefresh`: markup and events. Start here                           |
| `loading-state.ts`      | whether it loads, for apps that keep the state and for those that do not |
| `controller-options.ts` | live props → options of the cdk                                          |
| `context.ts`            | `usePullToRefresh`                                                       |
| `labels.ts`             | our English words                                                        |

## Markup

```
div[data-pull-to-refresh]           data-refreshing, data-pulling, data-armed by the cdk
  button                            for keyboards and screen readers; hasButton={false} leaves it out
  div[data-pull-indicator]          the ring, or `indicator`
  div[data-pull-content]            aria-busy
  span[role=status]
```

## Invariants

- With a height and `overflow-y-auto` the root is the scroll container; else it follows the one around it, or the page.
- The ring is CSS on `--pull-progress`: an indicator of the app can use the same number.
- `onProgress` is read once: with it every frame calls the app.
- After a failure nothing is announced as updated (`hasFailed`), also when the app keeps the state.
- `indicator()` in the JSX is a function: the parts in it read the context.

## Tests

- `libs/ui/tests/pull-to-refresh{,.server}.test.tsx`; cdk `libs/cdk/tests/pull-to-refresh*.browser.test.tsx`; ui-docs examples `pull-to-refresh-*`.
