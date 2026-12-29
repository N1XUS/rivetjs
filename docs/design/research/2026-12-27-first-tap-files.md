# First tap: files a page loads (2026-12-27)

Status: measured in trial builds of `apps/ui-docs`; nothing here is in Rivet yet. Working notes, scripts and every number: `experiments/addressed/first-tap/plan.md` (Ukrainian), `experiments/addressed/first-tap/README.md`.

## Question

- First tap on the live docs reacts late (iPhone Safari). One press needs more than 90 % of the page's code, in 45 files on a median example page and 134 on a showcase page.

## Finding: the co-load planner gives a file no price

- `libs/router/build/coload.ts` merges chunks only when their page sets are identical, so no page ever gets a spare byte.
- A request costs about as much as 1.8 KB on the wire. 2,789 files have 2,546 different page sets, so almost nothing merges.
- Trial rule: merge while the files a load saves are worth more than the bytes it did not ask for. Patch: `experiments/addressed/first-tap/coload-price.patch` (`RIVET_COLOAD_PRICE=4500` source bytes a file; off by default).

| | files | KB gzip | press → change, slow | fast |
| --- | ---: | ---: | ---: | ---: |
| Examples today | 45 | 80 | 811 ms | 89 ms |
| Examples merged | 15 | 80 | 632 ms (−24 %) | 53 ms (−33 %) |
| Showcase today | 134 | 207 | 2,315 ms | 412 ms |
| Showcase merged | 67 | 195 | 1,973 ms (−13 %) | 340 ms (−14 %) |

- 34 example and 11 showcase pages, empty cache, builds in turn, 3 repeats; slow = 150 ms / 200 KB/s / 4× CPU, fast = 60 ms / 1,125 KB/s. Percentages = median over pages.
- 2,156 of 2,161 examples pass their own steps; the other five fail the same way without the change.
- Cost: 178 examples heavier by more than 5 KB (worst 19 KB), docs pages with components +5 KB.
- Open: Safari, cache loss between releases, other apps, stability of the plan (a small source change moved two pages by +19 KB).

## Tried, not worth it alone

- Route preload lists out of `app` when the client router is off: −11 KB gzip on 17 of 9,099 pages, no measurable change in time.
- Wider proof for `ButtonLite`: 11 of 1,932 pages lighter, mostly by 3.4 KB. Ceiling 284 of the 753 pages with a `Button`: the others need the press code for something else.
- Template-free runs for more syntax: 85 % of the refusals of live components are nesting (dependent, component root, component children), not syntax.

## Bug found on the way

- `moduleFacts().statics` counts `import type` / `export type … from` as code imports (`libs/compiler/rust/src/facts.rs`, `ImportDeclaration`, `ExportNamedDeclaration`, `ExportAllDeclaration`). Effect on the light Button: one file.

## Next

- Planner price into Rivet: needs the user's go, a Safari check and a cache-loss measurement.
- Files before the tap: tried together with the merged files, see the last section.
- A single adopting run was tried, see below.

## One adopting run instead of probe + adopt

- Trial build, 15 pages: each unit's node positions recorded once, then the unit runs once over the server nodes. Every unit worked, nested ones too; the examples' own checks pass 15 of 15.
- Script time on the first press: -16 % (median, CPU x4), about 7 ms; showcase-shop 232 → 167 ms. The probe is 40 % of script time, but most of that is code running for the first time, which moves to the remaining run.
- On a slow network about 1 % of the wait. Worth doing for heavy pages, not the fix for the first tap: the files have to be there before the tap.

## Files before the tap

- Trial: merged build, code and stylesheets of visible controls fetched right after the first paint. Slow network, CPU x4, touch, Chromium.
- Docs header (theme button, 5 pages): tap 2.5 s after paint 1,217 → 108 ms, 1 s after paint 1,201 → 457 ms. Merging alone: 970 / 978 ms.
- The stylesheets matter: scripts alone stop at ~360 ms, because the menu asks for three small CSS files on the tap.
- Example and showcase pages gain nothing from the earlier start (they already start with the first paint), only from merging.
- Home page (411 KB) stays slow; starting everything at once makes a very early tap worse. It needs an order: pressed, visible, rest.
- First paint +4 ms (median). Price: 131 KB on a docs page for visitors who press nothing (0 today).
- Examples' own checks: 1,690 of 1,691, the same one fails without the change.

## Why it is heavy, and the concept

- The framework is small (signal button 5.8 KB brotli; React hello 56.8). The weight is the component library (cdk Button 21.4, Menu 59.3) and packing: the same menu is 126-136 KB gzip on the built site.
- One own file for the docs header: 77 KB, tap 1 s after paint 1,298 -> 201 ms, 2.5 s 1,317 -> 79 ms.
- One own file a page: 45 -> 1 file, 72 -> 49 KB brotli; tap 1 s after paint 395 -> 41 ms on examples, 1,531 -> 480 on showcases. Price: the next page costs 36 -> 54 KB, ten pages 306 -> 614 KB gzip, so it needs a shared base (not tried).
- Menu with no component in the browser, wired by hand to the unchanged cdk behaviour functions: 31.1 KB against 59.3, same end state on 15 of 15 steps. Not proven: a compiler that writes this, submenus, dynamic lists, context, large pages.
- Scripts and full numbers: `experiments/addressed/first-tap/README.md`, step 6.
- 53 cdk families already keep behaviour in its own file: median 9.8 KB against 27.6 with the component; ten families together 48 against 103 (weights, not a working page).
- Who splits: in application code 80-94 % of handlers and effects take only signals, props, row data and plain values, so a compiler can lift them without marks; the rest would run as components do today. In our own libraries the obstacle is our helpers (`splitLive`, `contextProps`).

## Trial compiler

- `experiments/addressed/snapshot/`: runs the ordinary page once at build time and ships the HTML plus only the functions still alive and their state. No component in the browser, no marks in the source. Prototype, Rivet unchanged.
- cdk Menu: 43.4 KB against 59.2 the usual way and 31.1 by hand; 15 of 15 steps the same.
- 659 cdk examples with their own checks: 66 fail in the harness either way; of the other 593, 551 pass, 39 fail only here, 3 do not build. Median 26.3 against 29.6 KB; 369 lighter, 179 heavier.
- Lists were up to 4x heavier; rows written once fixed most of it (virtualizer-table 298 to 76 KB, usual 67).
- Second round, same day (details: README step 8): cdk 551 of 594, median 25.8 against 29.6 KB; page and later content in two files works in 546 of 551; waking takes a third of the CPU on small pages (10 against 31 ms); Safari in the iPhone Simulator works, early taps included.
- Whole pages are heavier: all 11 showcase pages that build, median 1.31x. Five showcase pages together 383 against 145 KB, since instances repeat state and content.
- Per-visitor data: one code file serves every visitor, own part 2-4 KB, but producing it costs 22-200 ms per request today. Fits prerendered pages only.
- Proposal, not decided: do not move Rivet to this model; do earlier loading + merged files first, then take over "later content in its own file" and "wake without running the parents".
- One own file a page, checked on 2,155 examples: none fails only because of it.
