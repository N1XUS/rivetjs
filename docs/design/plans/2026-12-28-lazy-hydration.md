# Lazy hydration in Rivet: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans, task by task. Steps use `- [ ]`.

- Status: **draft 2026-12-28, not approved.** The user approved writing the plan, not changing Rivet.
- **Goal:** replace resumability with lazy hydration: the server renders as today, the browser preloads the page's code and runs it once over the server's nodes.
- **Architecture:** the server evaluates a page in the browser's order and notes only what stands out of document order, plus loaded data. The browser runs the ordinary `target: "dom"` code; each template clone takes the server's next element. A page with nothing alive ships no code.
- **Tech stack:** Rust/oxc compiler (wasm, Docker build), TypeScript runtime, Vite/Rolldown, vitest, Playwright.
- **Spec:** [`experiments/addressed/hydrate/README.md`](../../../experiments/addressed/hydrate/README.md) (behaviour, numbers, limits). The code beside it is the working reference; port the behaviour, not the text patches.
- **Ruling behind it:** user, 2026-12-27: resumability as the base was a mistake; the client normally gets only events and `clientEffect`.

## What it gives, what it costs (prototype against today's Rivet)

| | Result |
| --- | --- |
| JS | ui pages -35 … -50 %; apps with the router -22 … -42 % |
| HTML, brotli | -42 … -75 % |
| Server time | -11 … -63 % on the six ui pages, measured before the later cost below |
| CPU, load plus first use, Safari | -11 … -32 % on ui pages; operations equal |
| **Loss:** CPU at load, Safari | +24 … +30 % on dashboard, pricing, storefront-product; +12 % on operations |
| **Loss:** JS on simple pages without ui parts | 3.3-4.6 → 11-12 KB (today they get the lite runtime) |
| **Loss:** notes on the server | now 3-13 % of the render on larger pages, was 2-6 % |
| **Loss:** a button pressed before the code came | nothing happens; links, forms and typed text work |

## Global constraints

- `libs/compiler/rust/**`: only the root agent edits it and runs `libs/compiler/rust/build.sh` (Docker). No Rust toolchain on the host.
- No new word for app authors: the compiler and the server decide.
- At most 3 GB RSS per process tree. `export PATH=/Users/denisseverin/.nvm/versions/node/v26.5.1/bin:$PATH` first.
- Until task 14 the default stays `derived`, and its output stays byte for byte the same: `sh scripts/zero-cost/check.sh` prints `runtime + lanes: identical` after every task.
- Every task updates the nearest `CLAUDE.md`, runs `node scripts/gates/run.ts`, and is committed by path only (skill `rivet-safe-commit`).
- Never run handlers at build time. `chunks: "route"` stays.
- Breaking changes are allowed; no shims, no aliases.

## Before the start

- [ ] Work of other sessions in `libs/` is committed. On 2026-12-28 `git status --short libs` shows 1,778 entries, `dom-derived.ts`, `server-derived.ts`, `server.ts` and compiler `vite.ts` among them.
- [ ] Baseline from that commit in `.artifacts/lazy-hydration/base/`: `size-report`, `frames.mjs`, `apps/ssr-bench`, `apps/dom-bench`, `apps/resume-bench --suite real`, and time + RSS of `ui-docs:build`. All later comparisons use these files, not the table above.

## Files

| File | Job |
| --- | --- |
| `libs/runtime/wake-record.ts`, `wake-flag.ts` (new) | Types of what the server sends; build constant `WAKE` |
| `libs/runtime/dom-wake.ts` (new) | Browser: waking (`client.js`) |
| `libs/runtime/dom-wake-late.ts` (new) | Browser: late parts (`stream.js`) |
| `libs/runtime/dom-wake-typed.ts` (new) | Browser: text typed before waking (`typed.js`) |
| `libs/runtime/server-wake.ts` (new) | Server: browser's order, regions, notes (`order.js`) |
| `libs/runtime/server-wake-count.ts` (new) | Server: element numbers while writing (`count.js`) |
| `libs/runtime/server-wake-alive.ts` (new) | Server: is anything alive |
| `libs/compiler/rust/src/compile/wake.rs` (new) | Server code in the browser's order, alive marks, proof for `ref` |
| `libs/router/server/wake.ts`, `libs/router/client/wake.ts` (new) | Page around the shell; start and moves |
| `dom-v2.ts`, `dom-async.ts`, `dom-resource.ts`, `server.ts`, compiler `vite.ts`, router `render.ts` / `codegen.ts` / `vite.ts` | Hooks and the switch |

## Review focus

Cases no prototype check covers. Each has its test in the task named.

1. An extension or a translator changed the HTML before waking: the page works, that part is drawn anew, no text twice (task 1).
2. The page's code does not load (offline, files of an old deploy): text stays readable, links and forms work, one `rivet:wake-error` event (task 6).
3. Server and browser disagree on a value (time zone, `Date.now()`): the browser's value wins, neighbours are not mixed up (task 2).
4. A cached page or shell served to many visitors: notes and data are those of its own HTML, never of another render (task 9).
5. Many renders at once: ids, notes and the alive verdict do not leak between them (task 5).

---

## Part A: the engine

### Task 1: The browser wakes a page in document order

**Files:** create `wake-record.ts`, `dom-wake.ts`, `dom-wake-typed.ts`; modify `libs/runtime/dom-v2.ts` (clone near line 80, insertion and the two `textContent = ""` places), `libs/runtime/package.json` (`./dom-wake`), `libs/compiler/vite.ts`; test `libs/runtime/tests/wake-browser.test.ts`, `libs/compiler/tests/vite-wake.test.ts`.

**Interfaces, produces:**

```ts
// wake-record.ts
export interface WakeRecord {
  /** Clone number → element number; -1 = made and thrown away. Absent: document order. */
  o?: Record<number, number>;
  /** Loaded data in the order the browser asks for it. */
  d?: WakeData[];
  /** Lazy parts to load before waking. */
  l?: string[];
}
export type WakeData =
  | { v: unknown; t?: 1 } | { y: unknown } | { r: unknown } // Async value (t: its load reads signals); router table; resource state
  | { s: 1 } | { w: number } | { x: number }; // Suspense; late part; hole the browser loads itself
// dom-wake.ts
export function wake(view: () => unknown, root: Element, record?: WakeRecord): () => void;
// compiler option, removed in task 15; default process.env.RIVET_MODEL ?? "derived"
interface RivetResumeOptions { model?: "derived" | "wake" }
```

- `dom-v2.ts` gets one hook object `_wake: { claim, place, wipe } | null`, null outside waking. It stands behind a build constant `WAKE` (new `libs/runtime/wake-flag.ts`, switched by the plugin the way `LAZY_ROWS` is), so a `derived` build keeps its bytes. The same constant guards the counting in `server.ts` (task 2).
- `model: "wake"`: both targets compile without `resume`; no boundary walk, no loader, no derived runtime.

- [ ] Failing browser tests. Server HTML from today's `target: "server"` without `resume`. Names: `takes every server element` (0 made anew, same nodes by `===`), `a click works after waking`, `typed text stays and reaches the signal`, `a list, a condition and a spread wake`, `a changed page is repaired` (one element removed, one text wrapped in `<font>`: whole text equals a fresh render), `cleanup removes listeners`.
- [ ] `npx vitest run --project runtime libs/runtime/tests/wake-browser.test.ts` fails: no `dom-wake`.
- [ ] Implement. Port `claim` / `place` / `pair` from `client.js`; ids inside `wake` come from `withIdScope("rv", …)`, so they equal the server's.
- [ ] The same tests pass; `vite-wake.test.ts`: a `model: "wake"` build contains no `derived` module and no inline loader.
- [ ] DOM bench against base, rounds taking turns: mount and update in a `WAKE` build within noise (one null check per clone and insertion). `sh scripts/zero-cost/check.sh`: identical.
- [ ] Commit `feat(runtime,compiler): wake server markup with the page's own code, behind resume.model`.

### Task 2: The server renders in the browser's order

**Files:** create `rust/src/compile/wake.rs`, `server-wake.ts`, `server-wake-count.ts`; modify `rust/src/lib.rs`, `rust/src/compile.rs`, `libs/compiler/index.ts` (option `wake?: boolean`), `libs/runtime/server.ts` (record writer, raw pieces, `ErrorBoundary` take-back); test `libs/compiler/tests/wake.test.ts`, `libs/runtime/tests/server-wake.test.ts`, more cases in `wake-browser.test.ts`.

**Interfaces, produces:**

```ts
// server-wake.ts
export interface WakePage { html: string; record: WakeRecord; alive: boolean }
export function renderWake(view: () => unknown, options?: { signal?: AbortSignal }): WakePage | Promise<WakePage>;
// ABI called by compiled code
export function _ready(value: unknown): unknown;
export function _maybe(seen: Uint8Array, site: number, whole: number, get: () => unknown): unknown;
export function _open<T extends object>(seen: Uint8Array, site: number, props: T): T;
export function _spread(seen: Uint8Array, site: number, ...parts: object[]): object;
```

What `wake.rs` writes (today done on the finished text by `inTurn` and `waiting` in `serve.mjs`):

- `template(F, [a, attribute(…)])` → `template(F, () => [0, _ready(a), attribute(…)])`;
- a prop that can change by the DOM target's own rule (`dynamic` in `dom_v2.rs`) → `_maybe`; one that is plainly text, a number or an object stays as it is;
- a condition with JSX among a component's children, and a changing value in a fragment → a function;
- a place with anything after it in the same parent gets `<!--[-->` … `<!--]-->`.

- [ ] Failing compiler tests: one snapshot per rule above; with `wake: false` the output is today's.
- [ ] Failing runtime tests: `document order needs no record` (`record` is `{}`), `a table body built before its table is noted`, `icon={folder()}` (first and second render give the same HTML and record), `a failed ErrorBoundary takes its count back`, `ids are the same on both sides` (a prop worked out twice uses no extra id), `a value that differs in the browser wins and its neighbours stay`.
- [ ] Implement, build the wasm once, tests pass; `npx nx run compiler:parity` and the oracle stay green.
- [ ] All ui examples in four parts at once: clone order equal on both sides. Prototype: 181 of 181, every 12th page.
- [ ] Commit `feat(compiler,runtime): server render in the browser's order, notes for what stands out`.

### Task 3: Byte writers and cached rows count too

- Prototype gap: it counts only the string writer. The node adapter uses the byte writers of `server.ts`; `server-incr` replays rows from its cache.
- **Files:** `server.ts` (`planBytes`, the `writer.claim` list loops), `libs/runtime/incr/*`, `server-cache.ts`; test `libs/runtime/tests/server-wake-bytes.test.ts`.
- **Interfaces, produces:** `renderWake(view, { writer?: ServerWriter })` (`ServerWriter` is in `server.ts`); with a writer `html` is `""` and the bytes are in the writer. A cached row or fragment stores its element count and its own notes beside its bytes.

- [ ] Failing test `bytes and string give the same page`: every page of tasks 1-2 and a 1,000-row list; equal HTML, equal record.
- [ ] Failing test `a cached row keeps its numbers`: second render from the cache, then waking takes every element.
- [ ] Implement; tests pass.
- [ ] `apps/ssr-bench`, Rivet lanes, base and change taking turns: CPU per page not above today's. If it is, profile here; do not go on.
- [ ] Commit `feat(runtime): element numbers in the byte writers and cached rows`.

### Task 4: Pages that wait, and streaming

- **Files:** create `dom-wake-late.ts`; modify `server-wake.ts`, `dom-async.ts`, `dom-resource.ts`, `libs/runtime/lazy.ts`; test `server-wake-stream.test.ts`, `wake-stream-browser.test.ts`.
- **Interfaces, produces:**

```ts
export interface WakePart { n: number; html: string | null; record: WakeRecord; alive: boolean } // html null: the browser loads it
export function streamWake(view: () => unknown, options?: { deadline?: number; signal?: AbortSignal }): AsyncGenerator<WakePage | WakePart>;
```

- JSON data goes with the page; Date / Map / Set / bigint as the router's table (`resume-format.ts`, kept); a function, an unknown class or a failed load = a hole: the server's elements stay until the browser's own load ends.
- `deadline` counts from the start of the render; the shell is always waited for.

- [ ] Port the pages `waits/` and the cases of `streams.mjs` as tests: code first / in the middle / last, response cut, signal changed, deadline 100 ms, CSP nonce, visitor gone, server gone before the shell. Each: every control works, 0 elements made anew at waking, no unhandled rejection.
- [ ] They fail, implement, they pass.
- [ ] Commit `feat(runtime): wake pages with Async, resource, lazy parts and streamed content`.

### Task 5: Nothing alive, no JavaScript

- **Files:** create `server-wake-alive.ts`; modify `wake.rs` (and `handlers.rs`, where server code drops handlers); test `libs/runtime/tests/wake-alive.test.ts`, `libs/compiler/tests/wake-ref.test.ts`.
- **Interfaces, produces:** the `alive` of tasks 2 and 4; ABI `_alive()` for a given handler, `_keep(...refs)` for a `ref` that only remembers its element.
- Alive: a handler really given this time, `on:` / `window:` / `document:`, `bind:` / `model:` / `prop:`, `clientEffect`, `clientEvent` without `standalone: false`, a client-only part, a load the browser has to repeat, a `ref` that does something.
- `ref` (user's rule: prove that it is alive): one that only puts the element into a variable or a `ref()`, hands it to another such ref or looks at the DOM is not alive. A `ref()` becomes alive when somebody reads it. What cannot be proven dead counts as alive.

- [ ] The 38 pages of `alive-check.mjs` as a test table with their known answers; `renders at once do not share a verdict` (an alive and a still page, 20 each, mixed).
- [ ] They fail, implement in the compiler (no source marks), they pass.
- [ ] All ui examples: the only pages that lose their code against task 4 are the prototype's 214 still ones.
- [ ] Commit `feat(compiler,runtime): pages with nothing alive ship no code`.

**Stop here and report:** the engine on its own, server time and JS against base.

---

## Part B: the router

### Task 6: A routed page: data, forms, errors, streaming

- **Files:** create `libs/router/server/wake.ts`, `libs/router/client/wake.ts`; modify `render.ts`, `app.ts`, `build/codegen.ts`, `build/vite.ts`; test: the existing router and forms suites with `RIVET_MODEL=wake`, new `libs/router/tests/wake-page.test.ts`.
- **Interfaces, produces:**

```ts
// server/wake.ts
export interface PageFiles { entry: string; preload: string[] }
export function pageOpening(shell: WakePage, at: { start: string; end: string }, files: PageFiles, route: string, nonce?: string): string;
export function pagePart(part: WakePart, nonce?: string): string;
// client/wake.ts
export function startPage(view: () => unknown, root: Element): Promise<void>;
```

- Not alive: no data, script or `modulepreload`. A late part that is alive brings them.
- `<link rel=modulepreload>` for the route's files, `<script type=module async>` for the entry. Page files start with `//# allFunctionsCalledOnLoad` (helps Chromium, no effect in Safari).
- Loader data goes once; no loader runs again to wake. A nonce that is not a nonce by its letters is refused.

- [ ] Failing tests: `a still page has no script and no preload`, `an alive late part brings the code`, `loader data is in the page once`, `a form sent before waking posts natively`, `a page whose code fails stays usable` (assets blocked: links and forms work, one `rivet:wake-error`).
- [ ] Implement; then the suites one after another with `RIVET_MODEL=wake`: `npx vitest run --project router`, `--project forms`, `--project examples --maxWorkers=1`. Red only for tests of the derived wire format; list each in the commit.
- [ ] The auth-sessions limit "no JavaScript before the first use" becomes a byte limit for the whole page: the approach breaks the old one on purpose.
- [ ] Commit `feat(router): routed pages on lazy hydration`.

### Task 7: Moves between pages

- **Files:** `libs/router/client/wake.ts`, `client/index.ts`, `client/layouts.ts`, `client/transitions.ts`, `build/codegen.ts`; test: suites nested, navigation, nav-api, document-links, live-nested, depends, stopped-links, deferred-app, transitions, prefetch.
- **Interfaces, consumes** `startPage`. **Produces** `startRouter(levels: LevelTable): void`, loaded beside the page, run after waking.
- Layouts both pages share keep their nodes and state. A page without browser code is a document link. From a still page links load documents unless `clientRouter: true`.
- A link clicked before waking opens a document. The step of `examples/forms-in-overlays` that clicks 40-50 ms after the start and expects no new document waits for `rivet:awake` first; say so in the test.

- [ ] The ten suites with `RIVET_MODEL=wake` fail, implement, they pass (prototype: 85 of 85 steps).
- [ ] New test `still, alive and late pages`: the 8 checks of `routes-zero.mjs`.
- [ ] Commit `feat(router): client navigation on lazy hydration`.

### Task 8: Addresses, prerender, languages

- Never tried in the prototype: `base`, `trailingSlash`, `fill`, groups, static mode, `import.meta.glob`, i18n builds.
- **Files:** `build/codegen.ts`, `build/vite.ts`, `libs/i18n/*`; test: suites base, trailing-slash, static, fill, groups with `RIVET_MODEL=wake`, `libs/i18n/tests`.
- One entry per route and language; the page names the files of its own language.

- [ ] Suites fail, implement, they pass; new test `a prerendered page equals the served one` (HTML and record).
- [ ] `npx nx run docs:build` with `RIVET_MODEL=wake`: all pages, at most 3 GB; time against base in the commit.
- [ ] Commit `feat(router,i18n): base, slashes, static output and languages on lazy hydration`.

### Task 9: Caches, early hints, dictionary

- **Files:** `server/route-cache.ts`, `server/shell-cache.ts`, `runtime/server-shell.ts`, `server/early-hints.ts`, the dictionary code; test: suites `route-cache*`, `shell-*`, `early-hints`, `dictionary*`, `csp*` with `RIVET_MODEL=wake`.
- A cached page stores the whole response, notes included. A cached shell stores its record; each hole is a late part with numbers of its own (task 4), so filling it changes no number of the shell.

- [ ] New failing test `a cached shell serves two visitors`: different holes, one still and one alive; each wakes with its own data.
- [ ] Suites fail, implement, they pass; `scripts/real-app-prof/run.ts` not above base.
- [ ] Commit `feat(router): page and shell caches, hints and dictionary on lazy hydration`.

---

## Part C: tools and libraries

### Task 10: Dev server

- **Files:** compiler and router `vite.ts`, `libs/runtime/hot*.ts`, `libs/devtools/*`; test: `runtime-dev`, `cdk-dev`, `libs/router/tests/dev-resume.test.ts`, `dev-errors.test.ts`.
- Dev wakes the same way as production. An edit redraws the component as today's hot reload does.
- A mismatch warns once with component, file and line, what the server had and what the browser wanted. New code RV2109; its page comes from `node libs/docs-kit/cli.ts errors apps/docs`.

- [ ] Failing tests: `dev page wakes`, `edit keeps the page`, `mismatch names the component`; implement; pass.
- [ ] Commit `feat(compiler,router,devtools): dev server on lazy hydration`.

### Task 11: Islands, head, motion, stores

- **Files:** `libs/bridge/*`, `libs/bridge-*/`, `libs/kit/*`, `libs/motion/*`; test: their suites with `RIVET_MODEL=wake`.
- An island is a hole that the framework's adapter fills: its elements are not counted, its `client` policy decides when it starts. A page whose only live part is an island ships the adapter, not Rivet's runtime (today's T7b).

- [ ] Suites one project at a time: list the red ones, fix, green; `apps/island-bench` bytes not above base.
- [ ] Commit `feat(bridge,kit,motion): islands and head on lazy hydration`.

### Task 12: Controls without JavaScript

- Why a task of its own: 51 of 2,165 ui examples ship nothing today and would ship code after task 5. The cdk part attaches press, hover and focus handlers although nobody listens.
- Families: button and close-button without a handler, accordion, checkbox, table, link, breadcrumbs, pressable-feedback, and the cards, alerts, kpis and widgets that hold them.
- Way: keep today's proof (`facts-native.ts`, `$native: 1`, native markup, state from CSS). It does not need resumability, only the walk over the program. Not the light button (`native-lite.ts`): the user called it a hack that does not scale; it goes in task 15.
- **Files:** `facts-native.ts`, `facts-callsite.ts`, `vite.ts` (run the walk for `wake` without boundary names), `libs/ui/src/components/{link,breadcrumbs,pressable-feedback}/*` (new `// @rivet-native` lines); test `libs/compiler/tests/native-wake.test.ts`, `libs/ui/tests-components/native-wake.test.ts`.
- **Interfaces, consumes:** `ComponentBoundaryFacts.source` (`libs/compiler/index.ts`: has a change source of its own); `facts-native.ts` asks it instead of "is a boundary". Produces nothing new.

- [ ] Failing test over the 51 names (list below): 0 scripts and 0 preloads each; keyboard and pointer steps of `accordion-basic` and `checkbox-basic` pass with JavaScript off.
- [ ] Failing test `a live neighbour does not break it`: a native accordion beside a counter; both work after waking, no element made anew.
- [ ] Failing test `an accordion somebody listens to stays alive`.
- [ ] Implement; pass. A page that cannot be proven is named in the commit with its reason.
- [ ] Commit `feat(compiler,ui): native controls need no code on lazy hydration`.

The 51: accordion-{basic,disabled,faq,multiple,surface,without-separator}, alert-{basic,custom-styles}, breadcrumbs-{basic,custom-separator,custom-styles,disabled,items,level-2,level-3}, button-{brand,disabled,full-width,icon-only,sizes,variants,with-icons}, card-{custom-styles,horizontal}, checkbox-{basic,custom-styles,default-selected,external-label,full-rounded}, close-button-{custom-styles,default,with-custom-icon}, empty-state-{outline,with-background}, item-card-{device-list,group-linked-accounts,without-icon}, kpi-{with-actions,with-footer}, link-{basic,custom-icon,custom-styles,icon-placement,render-function,underline-and-offset}, pressable-feedback-standalone, separator-with-label, table-{basic,custom-styles,secondary-variant}, widget-table.

---

## Part D: the decision and the switch

### Task 13: Everything on the new model, then measure

- [ ] With `RIVET_MODEL=wake`, one project at a time: `cdk`, `cdk-browser`, `cdk-components`, `ui`, `ui-components`, `docs`, `ui-docs`, `docs-kit`; then `cdk-docs:build`, `ui-docs:build`. Fix or list each red with its cause.
- [ ] The resume fuzz compares a woken page with a fresh render after the same steps; no difference in both projects.
- [ ] Every ui and cdk example by its own steps, cold, Chromium and WebKit (`cli.ts cold`; WebKit runs in CI, it is not installed here). Safari by `ios.mjs`: 54 examples, 14 showcases, routed apps.
- [ ] Report `docs/benchmarks/<date>-lazy-hydration.md`, base and change taking turns, at least 3 rounds:

| Measure | Bar |
| --- | --- |
| JS per page, ui and apps | at least 20 % below base |
| HTML per page | below base |
| Server CPU per page, p99, RSS | not above base |
| CPU, load plus first use, Chromium and Safari | not above base |
| CPU at load alone | at most 30 % above base on any page, median at most 15 % |
| DOM mount, update, heap (`dom-bench`) | within noise |
| Heap, ui pages | not above base |
| Build time and RSS, ui-docs | not above base, under 3 GB |
| Still pages | 0 KB, none less than base |

- [ ] **Decision of the user:** switch, fix first, or stop. A missed bar is named with its number. Nothing below starts without a yes.

### Task 14: Make it the default, with the documents

- **Files:** default in compiler `vite.ts`; every text that explains resuming: `README.md`, `docs/guides/*` (16 files), `apps/docs/content` (110), `apps/cdk-docs/content` (110), `apps/ui-docs/content` (48), `templates/` (63), `libs/mcp/ai` (8), skills. The counts are matches of `resum…` / `hydrat…`, not all need a change.
- New `docs/guides/waking.md` replaces `resumability.md`: what ships, what is alive, what happens before waking, streaming, mismatches. The public word is "lazy hydration".

- [ ] Change the default; whole `node scripts/gates/run.ts --all`; `--update-baselines` for zero-cost, size and frames with the reason in the commit.
- [ ] Sweep with skill `rivet-docs-sweep`; regenerate llms, MCP data, AI files, error pages; each `--check` passes.
- [ ] `grep -rniE "resumab" README.md docs/guides apps/*/content templates libs/mcp/ai` finds only history.
- [ ] Commit `feat!: lazy hydration is the default`. Not pushed before task 15 is green.

### Task 15: Delete resumability

- **Goes, runtime:** `wake-flag.ts` with its branches, `server-derived*.ts`, `dom-derived*.ts`, `dom-adopt*.ts`, `dom-lite*.ts`, `dom-data*.ts`, `derived*.ts`, `resume-loader-derived*.ts`, `resume-hooks.ts`, `resume-tail.ts`, `server-resume*.ts`, `server-trigger.ts`, `build-loader.ts`, `lazy-rows.ts` and their branches in `dom-v2.ts`.
- **Goes, compiler:** `rust/src/resume/*`, `rust/src/compile/derived*.rs`, boundary parts of `facts-fixpoint.ts` and `vite.ts`, `native-lite.ts` with `button-lite.tsx`, options `resume.model`, `domData`, `roots`, codes RV2103-RV2106 where nothing raises them.
- **Stays:** `resume-format.ts` as the table for data that is not JSON (renamed `data-table.ts`), `registerClass`, `facts-callsite.ts`, `facts-native.ts`, `static-class.ts`, the incremental rows. Before a file goes, `grep` its exports: `resumedId` (cdk 73 files, ui 20) becomes `createId`.

- [ ] Delete in this order, tests green after each: router and compiler wiring, runtime, Rust (one wasm build), libraries, benches (`apps/resume-bench`, `apps/ssr-bench` lanes).
- [ ] Bytes of pages with a plain ui `Button` before and after `native-lite.ts` goes, in the commit.
- [ ] `grep -rnE "server-derived|dom-derived|resume-loader|RIVET_MODEL|_rWeak|_rListen" libs apps templates examples` finds nothing outside history.
- [ ] `node scripts/gates/run.ts --all`, both fuzz projects, `create-e2e.ts`.
- [ ] Commit `refactor!: remove resumability`; `experiments/addressed/` goes too, its README moves to `docs/design/research/`.

---

## Order

- 1 → 2 → 3 and 4 → 5 → 6 → 7. Then 8, 9, 10, 11, 12 in any order, one at a time: 8 and 9 share router files, 10 and 12 share compiler `vite.ts`. Then 13 → 14 → 15.
- Tasks 2, 5 and 15 touch Rust: root agent only.
- Biggest unknowns, worth reaching early: task 3 (server speed with counting), task 9 (shell cache), task 11 (islands).
- Way back: until task 14 delete the new files and hooks; after task 14 revert one commit; after task 15 only by git history.

## Not in this plan

- The small engine for simple pages (`small.js`: 5.3 instead of 11-12 KB). It covers 15 of 50 docs examples and no ui or cdk page, and is a second runtime to maintain. Worth a plan of its own if task 13 shows simple pages matter.
- One shared pack for popular parts: only a model so far, no visit statistics.
- Splitting code into a first and a late file: measured, more CPU, not worth it.
- Any wish to hold and repeat presses made before waking.
