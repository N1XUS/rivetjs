import { test } from "vitest";
import assert from "node:assert/strict";
import { brotliCompressSync } from "node:zlib";
import { minifiedDerived, minifiedDerivedDrag, minifiedDerivedLater, minifiedDerivedStream, minifiedDerivedVisible } from "../build-loader.ts";
import {
  DERIVED_LOADER,
  DERIVED_LOADER_CUTS,
  DERIVED_LOADER_DRAG,
  DERIVED_LOADER_LATER,
  DERIVED_LOADER_LATER_DRAG,
  DERIVED_LOADER_VISIBLE,
  DERIVED_LOADER_VISIBLE_DRAG,
  DERIVED_LOADER_VISIBLE_LATER,
  DERIVED_LOADER_VISIBLE_LATER_DRAG,
  DERIVED_STREAM,
} from "../resume-loader-derived.min.ts";

// Derived model loader (M2 lane R, R2; spec §3.2 budget ≤ 1 KB br): 1,023 B (2026-10-20) — the serialized loader's
// navigation-type reload fallback and the `mousewheel` passive type were left out to fit (see resume-loader-derived.ts).
// M2-R5 (2026-10-20): +20 B (1,043) for `data-g` (link clicks outside every boundary go to the router root): budget 1,048 B.
// DERIVED-C (2026-10-21): +79 B (1,122) for the fetch-ahead (`data-fo` modulepreloads after `load`; ssr-bench `/resume`
// 1000 rows first click 1×: latency 70.7 → 39.8 ms, 0 scripts on the click instead of 8); +38 B (1,160) for the cold press
// (default `data-events` hold pointerdown / pointerup / mousedown / mouseup / focusin / focusout, the focused element at
// dispatch in the held state: cdk fuzz PRESS pins): budget 1,160 B. ZERO R2 (2026-10-25, D5 listening records): +87 B
// (1,247) — tail `e` by boundary name: an event is held / boots / warms only inside a record whose name listens to its
// type (intent also on a `data-g` match: the router's links); static text and native controls nothing listens to stay
// native (no runtime, no chunk): budget 1,247 B. ZERO R7 (tail v2, S2): +58 B (1,305) — the name lookup reads `n[i][2]` and a run's member through its template.
// ZERO STATESPACE: +39 B (1,344) — native automaton controls (`data-nc`): no form-control hold, presses act natively, no replay.
// ZERO ONDEMAND (2026-10-26): +239 B (1,583) — fetch-ahead timing `data-fw` (idle default / load / intent) + Save-Data / 2G
// skip, the whole `data-fo` list at high priority on the first intent (no import waterfall: ui median frame first click
// on Slow 4G, see docs/guides/resumability.md "Fetch-ahead timing"), keydown + 80 ms hover-dwell intent, on `intent` pages
// hover events held without booting and dropped once the pointer left, `pointercancel` held (a cold touch press that turns
// into a scroll is cancelled, not left pressed): budget 1,585 B. SLIDER-KEY (2026-10-27): +48 B (1,631) — a cold keydown
// is held for the keys of the target's nearest `data-rk` (cdk thumbs / spin fields / composites; read by nothing since
// M6-CUT: a cold slider PageUp stepped the native range), a text field without its own `data-rk` keeps its caret keys:
// budget 1,635 B. COLD-CTXMENU (2026-10-27): +5 B (1,636) — a cold `contextmenu` inside the nearest `data-cm` (cdk
// MenuTrigger `trigger="contextMenu"`) holds the browser's own menu (it showed over the replayed ui ContextMenu): budget 1,640 B.
// CX-KEY (2026-10-28): +19 raw / +12 B br (1,648): body keydowns join an already-started boot / adopt queue.
// No new wake trigger or per-boundary data; the existing replay reaches the window listener adoption installs.
// CX-WAKE (2026-10-28): +198 raw / +90 B br (1,738) for cold keydown target/code pairing when data-events omits keyup.
// One capture listener only while cold keys await release; a map retains each cold key's code/target until its release. Chords and
// repeat keydowns release once, unrelated targets/releases never boot. Scroll uses the existing capture path (+0 loader B).
// LITE-BOOT (2026-10-29): +84 raw / +26 B br (1,764): the prime — with the background fetch-ahead the runtime starts and
// loads the page's boundary modules (`rt.w(document)`), so the first input dispatches inside its own task.
// Stabilization (2026-10-29): marked cold gesture surfaces capture the pointer before code arrives, retaining moves
// and release outside the handle. +51 B br plain, +36 visible, +49 lazy variants; no adoption before input.
// FIX-CORE (2026-11-01): a rejected runtime import is not cached, the next event retries it: +7 B br plain, +20 visible,
// +6 lazy, +15 visible+lazy (`tests/derived-boot-retry-browser.test.ts`).
// COLD-WK-LINUX (2026-11-02): a `touchstart` inside a boundary hearing clicks gives its target a no-op click listener
// (WebKit synthesizes no click otherwise): +21 B br plain, +23 visible, +19 lazy, +19 visible+lazy (`tests/derived-cold-tap-browser.test.ts`).
// KEYDOWN (2026-11-06): `ids` stops at a sole list's row opener (`$rs`) and intent after boot goes straight to `rt.w`
// (pointerdown on row 900 of 1,000: 1.4 ms → 26 µs per event at 4x CPU): +11 B br plain, +7 visible, +11 lazy, −1
// visible+lazy, +14 / +8 / +17 / +9 drag (`tests/derived-rows-walk-browser.test.ts`).
// KEYS (2026-11-10): the intent listeners for pointerdown / keydown / focusin fold into the delegated one (one capture
// listener per type) and, once the runtime runs, its walk (`rt.i`) replaces the loader's: 1,853 B br plain (−13), 2,030
// visible (−10), 1,932 lazy (−8), 2,107 visible+lazy (+3), 2,242 / 2,425 / 2,314 / 2,499 drag (−16 / −1 / −19 / +2):
// budgets 2,107 visible+lazy, 2,499 its drag variant.
// BCHAIN (2026-11-10): `data-b` holds a list of ids (`b.split(" ").map(add)`, written to keep the minified names, so a page's
// other text compresses as before): 1,870 B br plain (+17), 2,054 visible (+24), 1,934 lazy (+2), 2,111 visible+lazy (+4),
// 2,244 / 2,426 / 2,324 / 2,505 drag (+2 / +1 / +10 / +6); in page context −72 B br over 10 ui-docs frames (mixed ±30 per
// page, brotli noise): budgets 1,870 plain, 2,054 visible, 2,111 visible+lazy, 2,505 its drag variant.
// SHORTCUTS (2026-12-28): the first press of a window shortcut (`data-wk`) is sent to the element that names it: +86 B br plain (1,950),
// 2,118 visible, 2,032 lazy, 2,195 visible+lazy, 2,341 / 2,498 / 2,421 / 2,580 drag. Cut 6 takes it out again on every page without such
// an element, so those keep the budgets they had (visible+lazy 2,112, +1 of brotli noise).
/** Checks a loader against two budgets: as it is, and as the pages get it whose elements name no shortcut. */
function fits(loader: string, budget: number, plainBudget: number): number {
  const plain = DERIVED_LOADER_CUTS[6]!.reduce((code, [from, to]) => code.replace(from, () => to), loader);
  const size = brotliCompressSync(loader).length;
  const plainSize = brotliCompressSync(plain).length;
  assert.ok(size <= budget, `minified ${size} B`);
  assert.ok(plainSize <= plainBudget, `minified ${plainSize} B on a page without shortcuts`);
  return size;
}

test("shipped derived loader is current, inline-safe and fits 1,950 B brotli, 1,870 B without shortcuts", async () => {
  assert.equal(DERIVED_LOADER, await minifiedDerived(), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
  assert.ok(!/<\/script|<!--/i.test(DERIVED_LOADER));
  const size = fits(DERIVED_LOADER, 1950, 1870);
  console.log(`derived loader brotli: ${size} B`);
});

// ZERO ABI-SPLIT visible-only boot: the loader of a `data-boot="<ids>"` page = the loader above with `derivedVisibleBoot`
// spliced in at its `data-boot` start (the other pages' loader is unchanged): 1,768 B brotli at landing (+184 B); 1,823 B
// with SLIDER-KEY's `data-rk` hold; 1,953 B with the LITE-BOOT prime (it skips `data-boot` pages, the code ships anyway).
test("shipped visible-boot loader is current, inline-safe and fits 2,118 B brotli, 2,054 B without shortcuts", async () => {
  assert.equal(DERIVED_LOADER_VISIBLE, await minifiedDerivedVisible(), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
  assert.ok(!/<\/script|<!--/i.test(DERIVED_LOADER_VISIBLE));
  assert.ok(DERIVED_LOADER_VISIBLE.includes(".dataset.boot?(function("));
  new Function(DERIVED_LOADER_VISIBLE);
  const size = fits(DERIVED_LOADER_VISIBLE, 2118, 2054);
  console.log(`derived visible-boot loader brotli: ${size} B`);
});

// IDLE-PREFETCH lazy-part loaders: the loader of a page with `data-fl` = the loader above with `derivedFetchLater` spliced
// in place of its fetch-ahead link loop (pages without lazy parts keep the plain loader): 1,719 B brotli at landing
// (+83 B over the 1,636 B loader), 1,894 B with the visible boot too. LITE-BOOT prime: 1,840 / 2,022 B.
test("shipped lazy-part loaders are current, inline-safe and fit 2,032 / 2,195 B brotli, 1,940 / 2,112 B without shortcuts", async () => {
  assert.equal(DERIVED_LOADER_LATER, await minifiedDerivedLater(), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
  assert.equal(DERIVED_LOADER_VISIBLE_LATER, await minifiedDerivedLater(true), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
  for (const [loader, budget, plainBudget] of [
    [DERIVED_LOADER_LATER, 2032, 1940],
    [DERIVED_LOADER_VISIBLE_LATER, 2195, 2112],
  ] as const) {
    assert.ok(!/<\/script|<!--/i.test(loader));
    assert.ok(loader.includes(".dataset.fl.split("), "the lazy-part fetch is spliced in");
    assert.ok(!loader.includes('.split(" ").map(e=>l.head.append('), "in place of the plain link loop");
    new Function(loader);
    const size = fits(loader, budget, plainBudget);
    console.log(`derived lazy-part loader brotli: ${size} B`);
  }
  assert.ok(DERIVED_LOADER_VISIBLE_LATER.includes(".dataset.boot?(function("));
});

// COLD-DND drag loaders (pages whose `data-events` lists a drag type): each loader variant with `derivedDrag` spliced in
// (`$d` made first, asked before `rt?.on`, called on the held event); every other page keeps its loader byte for byte.
// At landing (2026-11-01): 2,204 / 2,388 / 2,273 / 2,451 B brotli (+389 / +399 / +384 / +380 B over their plain variants).
test("shipped drag loaders are current, inline-safe and fit 2,341 / 2,498 / 2,421 / 2,580 B brotli, 2,258 / 2,426 / 2,333 / 2,505 B without shortcuts", async () => {
  for (const [drag, plain, budget, plainBudget] of [
    [DERIVED_LOADER_DRAG, DERIVED_LOADER, 2341, 2258],
    [DERIVED_LOADER_VISIBLE_DRAG, DERIVED_LOADER_VISIBLE, 2498, 2426],
    [DERIVED_LOADER_LATER_DRAG, DERIVED_LOADER_LATER, 2421, 2333],
    [DERIVED_LOADER_VISIBLE_LATER_DRAG, DERIVED_LOADER_VISIBLE_LATER, 2580, 2505],
  ] as const) {
    assert.equal(drag, await minifiedDerivedDrag(plain), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
    assert.ok(!/<\/script|<!--/i.test(drag));
    assert.ok(drag.startsWith("(function(){const $d=(function(){"), "the add-on is made first");
    assert.equal(drag.split("$d(").length, 3, "asked before the runtime runs an event live, called on the held one");
    assert.ok(!plain.includes("$d"), "the plain loader carries none of it");
    new Function(drag);
    const size = fits(drag, budget, plainBudget);
    console.log(`derived drag loader brotli: ${size} B (+${size - brotliCompressSync(plain).length} B)`);
  }
});

// Derived stream add-on (DERIVED-C2): `$rD`, shipped once before a derived page's first streamed segment (the serialized
// stream add-on is 1 KB): 294 B brotli at landing.
test("shipped derived stream add-on is current, inline-safe and fits 400 B brotli", async () => {
  assert.equal(DERIVED_STREAM, await minifiedDerivedStream(), "stale resume-loader-derived.min.ts: run node libs/runtime/build-loader.ts");
  assert.ok(!/<\/script|<!--/i.test(DERIVED_STREAM));
  const size = brotliCompressSync(DERIVED_STREAM).length;
  assert.ok(size <= 400, `minified ${size} B`);
  console.log(`derived stream add-on brotli: ${size} B`);
});
