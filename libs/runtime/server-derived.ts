// Resumable server rendering (the derived model, the only resume model since M6; plan
// docs/design/plans/2026-10-18-derived-client.md, design docs/design/specs/2026-10-18-structural-resume-design.md §3.3).
// The compiled server module (`resume: { module }`) calls nothing but:
//
//   const B = _rB("Name", flags[, props]);   // boundary open: a record [id, parent, flags, name, …], the body's token
//   try { return _rBOut(B, <template>); }    // the boundary's rendered value: markers + the render-time context
//   finally { _rBEnd(B); }                    // boundary close (the body token leaves the stack, also on throw)
//   _rBAttr(B)                                // `data-b="<id>"` on the boundary's element root (ATTR flag: no comments)
//   _rSig(key, init[, options])               // keyed state: `signal(init)` whose value ships and whose tracked reads
//   _rSigStore(key, init)                     // record the reading boundary (wake list); `createStore(init)` likewise
//   _rFor(props)                              // a keyed `For` whose rows render from a compiled tape (DERIVED-S)
//
// Own subpath (`@rivetjs/runtime/server-derived`, pay-per-use); `@rivetjs/runtime/server-resume` re-exports its renderers as
// `renderResumable` / `resumableToString`. The render frame (one per render, AsyncLocalStorage) holds the render options,
// the row / branch marker counter and the derived recorder.
//
// Nothing else is recorded: no handler / binding / site records, no object table, no captures. The tail is one JSON
// script (`<script type="rivet/boundaries">`, `BoundaryTail` in resume-format.ts): boundary records with their keyed
// values, plus wake lists (which boundaries read which keys). The current boundary is the innermost body being
// evaluated (a per-render stack: component bodies run eagerly, in tree order) or, while the renderer walks a boundary's
// subtree (lazy slots, For rows, Show branches), the one `_rBOut` provided as a context frame around that subtree.
//
// Derived client (M2 lane R, R2): with the manifest and nonce in hand the tail also names each boundary's chunk (`m`), the
// keys its cold keydowns hold (`k`), the delegated event types (`data-events`), the runtime (`data-rt`) and `data-boot`
// (a load / idle / visible trigger), and the derived inline loader (`resume-loader-derived.ts`) follows it. Without a
// `manifest.runtime` the tail only.
import { foNames, laterUrls, urlsOf } from "./server-derived-fo.ts";
import { AsyncLocalStorage } from "node:async_hooks";
import {
  computed,
  createContext,
  createRoot,
  provide,
  selector,
  useContext,
  getOwner,
  runWithOwner,
  signal,
  _dispose,
  _scheduleFolds,
  _tracking,
  _wrapEffects,
} from "@rivetjs/reactivity";
import type { Disposer, EqualsOptions, Owner, Signal } from "@rivetjs/reactivity";
import { createStore, read } from "@rivetjs/reactivity/store";
import type { Store } from "@rivetjs/reactivity/store";
import { ATTRIBUTE, COMPILED, MARK, TEMPLATE, compiledTemplate, template, MARK_CHAIN, _attributeRecord, _markFragments } from "./template.ts";
import type { AttributeRecord, TemplateRecord } from "./template.ts";
import { CONSTANT, For, SCOPED, _forIncr, _forKeys, _onBranch, _onForList, _onForRow, _onForRowsDone, _scopedRecord } from "./server-structural.ts";
import type { ConstantGetter } from "./server-structural.ts";
import { _onErrorBoundary } from "./server-boundary.ts";
import { _onSlot } from "./slot.ts";
import { _list, renderToString, renderToWriter, type ServerWriter } from "./server.ts";
import { _asyncHook, _onAsync, _onAsyncContent, _onUserAsync } from "./server-async.ts";
import { _onDerivedResource } from "./server-resource-slot.ts";
import { _onSuspense, _SUSPENSE } from "./server-suspense-slot.ts";
import type { AsyncStream } from "./server-async.ts";
import { _CLASSES, _builtinKinds, _setUnrecorded, createEncoder, serialize, typeName } from "./resume-format.ts";
import type { BoundaryRecord, ClassHooks, ClassRegistry, DerivedAsync, DerivedDom, FlushTail, TableEntry } from "./resume-format.ts";
import { encodeTail, tailPieces } from "./server-tail.ts";
import { DOM_DATA_SERVER, derivedDom } from "./dom-data-derived.ts";
import type { DomList } from "./server-derived-dom.ts";
import {
  DERIVED_LOADER,
  DERIVED_LOADER_DRAG,
  DERIVED_LOADER_LATER,
  DERIVED_LOADER_LATER_DRAG,
  DERIVED_LOADER_VISIBLE,
  DERIVED_LOADER_VISIBLE_DRAG,
  DERIVED_LOADER_VISIBLE_LATER,
  DERIVED_LOADER_VISIBLE_LATER_DRAG,
  DERIVED_LOADER_CUTS,
  DERIVED_STREAM,
} from "./resume-loader-derived.min.ts";
import { _onEager, _onIsland, _onWeak } from "./derived-eager.ts";
import type { DerivedIsland } from "./derived-eager.ts";
import type { ListPlan, ServerValue } from "./server.ts";
import { _idScope } from "./id.ts";
import { omitted } from "./omitted.ts";
import { _trigger, EFFECT, ONLY as ONLY_KIND } from "./server-trigger.ts";
import type { ShellHole, ShellHookOptions, ShellSeal, _FrameSignals as FrameSignals } from "./server-shell.ts";
import { DEV } from "#dev";

/** Boundary flags (`_rB`'s `flags`; wire `BoundaryRecord[2]`); the compiler sets `INDEPENDENT` / `ATTR`. */
export const INDEPENDENT = 1,
  ATTR = 2,
  /** A keyed value of this boundary is not JSON data (not shipped): the browser renders the boundary instead of adopting it. */
  UNKEYED = 4,
  /** `INDEPENDENT` demoted at render: its props object holds a non-data value (a function, a class instance, a signal). */
  DEMOTED = 8,
  /** Its body returned nothing through `_rBOut` (early `return;` / a throw): no markers on the page. */
  SILENT = 16,
  /** Client trigger (derived client): materialise at load (`clientEffect` / `clientOnly` / a `load` island). */
  LOAD = 32,
  /** Client trigger: materialise at idle (`idle` island / effect). */
  IDLE = 64,
  /** Client trigger: materialise when its first element enters the viewport (`visible` island / effect). */
  VISIBLE = 128,
  /**
   * Dependency facts (DERIVED-C4): a dependent boundary whose subtree is closed (every reactive source it read from outside
   * is named in the wake lists, nothing it made escaped, it wrote nothing outside) and heavy enough: the browser adopts it
   * after its parent at idle, or earlier on an event inside it / a write its wake lists name, not with its parent.
   */
  DEFER = 256,
  /** `DEFER` whose subtree also read a source the wake lists cannot name (module level, a build pass): any write to such a
   * source in the browser adopts it first. */
  MOD = 512,
  /**
   * Conditional (M6-PARITY 6b, compiler: build verdict `conditional`): a boundary without a change source of its own. Its
   * record is kept only for a live instance (`keep` below); never on the wire.
   */
  COND = 1024,
  /**
   * ZERO CALLSITE (wire): an independent record whose unit reads no context a provider above it may set (the build's
   * context proof: `resume.free`, or a proven call site): its standalone adopt needs no ancestor unit (`dom-derived.ts`
   * `around`). Cleared with `INDEPENDENT` on a demotion.
   */
  CTXFREE = 4096,
  /**
   * ZERO CALLSITE (compiler: build verdict `resume.site`; never on the wire): independent only at a call site the build
   * proved (the caller passed this props object through `_rS`), dependent elsewhere.
   */
  SITE = 8192;
const TRIGGERS = LOAD | IDLE | VISIBLE;
/**
 * Keyed state flags (`_rSig` / `_rSigStore` `flags`, compiler-set; never on the wire). `LIT`: the initializer is a literal
 * tree (literals, arrays / objects of literals, templates without expressions), so the browser's adopt run evaluates the
 * same value — a key still holding that very init at the flush (identity: never written on the server; store writes copy)
 * ships nothing, and the browser's `_sig` / `_sigStore` start from their own init for the absent key (S1, ZERO 2026-10-25).
 */
export const LIT = 1;
/**
 * `DOMREAD` (ZERO X9, compiler-set when the browser reads the key's initial value back from the server markup — a text
 * node / attribute / property the compiler proved shows the value as is, decoded by `_lr`): a key still holding its init
 * at the flush (identity: never written on the server) ships nothing; a key written after it was rendered ships (the
 * markup may be stale against it, so the browser takes the tail value when present).
 */
export const DOMREAD = 2;

/** One boundary of a render (the token the compiled body holds). */
export interface Boundary {
  readonly id: number;
  readonly parent: Boundary | null;
  readonly name: string;
  flags: number;
  /** Independent boundaries: the props object (checked to be data at `_rB`). */
  props: object | null;
  /** ZERO REGRESS: `_rB` `read` — its props the browser reads back from the markup (`"key=path …"`, compiler-proved), else
   * undefined. */
  read?: string;
  /** Keyed state registered while this body evaluated: (key, current value getter[, `LIT` init[, DEV: its JSON]]), creation
   * order (`NO_SIGNALS`, shared and frozen, until the first). */
  signals: [key: string, value: () => unknown, init?: unknown, json?: string][];
  /** Occurrences per key once the unit registered many (a site registering twice in one boundary gets `key#2`, `key#3`, …;
   * `register`; keyed state of its lists' rows counts per row, ROW-KEYS), else null. */
  keys: Map<string, number> | null;
  /** Its `data-b` attribute record (`_rBAttr` ran, or BCHAIN: `_rBOut` put its id on its one root element — its own
   * record, or the same-root inner boundary's it joined): the element root carries `data-b`, `_rBOut` writes no comment
   * pair. Else null. */
  attr: AttributeRecord | null;
  /** `_rBOut` ran. */
  out: boolean;
  /** `Async`s with a fallback constructed while it was the current boundary (their `k` in `BoundaryTail.a`). */
  an: number;
  /** While its body evaluates: the owner whose context frame names it (`CURRENT`), and that owner's frame before. */
  fo: OwnerFrames | null;
  fc: unknown;
  /** Its render's recorder (`_rBEnd` needs no context lookup). */
  readonly x: DerivedRender;
  /** Dependency facts (DERIVED-C4): plain signals made in its unit, numbered (`"<id>.$<n>"` wake keys); reactive sources made in
   * its unit (signals, computeds: the deferral weight; its whole subtree's once flushed, `deferFlags`); `EAGER` / `MOD` marks
   * (below). */
  made: number;
  weight: number;
  mark: number;
  /** ROW-KEYS: `<For>`s started in its unit outside every row of it (their place names their rows' keyed state). */
  lists: number;
  /** `COND` boundaries: a read in its unit of a source that can change from outside its subtree (`note`). */
  hot?: boolean;
  /** A boundary below it keeps its record (flush). */
  kept?: boolean;
  /** STATIC-ZERO T3: its body installs a listener whose value was checked (`_rHandler` / `_rHandlers` saw a function). */
  on?: boolean;
  /** ZERO Z3 (`_rWeak`): kept only when the first flush also keeps a boundary that is not weak. */
  weak?: boolean;
  /**
   * STATIC-ZERO-2 D5: the event types its unit listens to (`_rB` `events`: own handlers + model bindings; `_rHandler` with a
   * function; spread listener props rendered while it is the current boundary; `*` = any: an `interaction` client trigger,
   * a handler of unknown type). Tail `e`: an event adopts only the records around its target that listen to its type.
   * Space separated, in first-seen order, `*` alone once any type: the compiler's `events` string as is (interned, shared by
   * every instance of the site — ZERO REGRESS: a `Set` per boundary and a union per record cost a 500-card page +25 % server
   * time), grown by `listen`.
   */
  ev?: string;
}
/** Reactivity's owner as the body sees it: `ctx` is its context chain (immutable frames, inherited by owners made under it). */
interface OwnerFrames {
  ctx: unknown;
}

/** The derived recorder of one render (held by the render frame, provided as the `DERIVED` context). */
export interface DerivedRender {
  boundaries: Boundary[];
  /** Bodies being evaluated, innermost last. */
  stack: Boundary[];
  /** Depth of discarded passes (`_rUnrecorded`: cdk collection build passes, slot probes) running now: no boundaries, no
   * keyed state, no triggers — as in the browser, where such a pass runs outside every unit. */
  off: number;
  /** `"<boundary id>.<key>"` → ids of the other boundaries whose reads tracked it. */
  wake: Map<string, Set<number>>;
  /** Wake lists changed since the last flush (patches re-send a changed list whole). */
  dirty: Set<string>;
  /** Boundaries written by the shell / earlier patches. */
  flushed: number;
  next: number;
  /** `derivedToString` / `renderDerived`: the render's manifest + nonce (the tail names chunks, the loader follows). */
  options: DerivedOptions | null;
  /** Delegated event types of every boundary (`_rB` `events`). */
  events: Set<string>;
  /** D5 (ZERO R2 / R-30): boundary name → the union of its instances' listened types written so far (tail `e`). */
  listened?: Map<string, string>;
  /** Boundary id → its cold-held keydown keys (`_rB` `keys`). */
  keys: Record<string, string>;
  /** A boundary has a client trigger: the loader starts the runtime at once (`data-boot`). */
  boot: boolean;
  /** `_rListen` selectors not yet attached to a top-level boundary. */
  listen: string[];
  /** Selectors of the shell's document click listeners (`data-g`). */
  clicks: string;
  /** `Async`s whose load was pending (DERIVED-C2): every one, those changed since the last flush. */
  asyncs: DerivedAsyncState[];
  changed: Set<DerivedAsyncState>;
  /** Streamed: settled segments that may be ready to write, a min-heap by id (validated when taken: `nextSegment`). */
  ready: DerivedAsyncState[];
  /** Every `asyncs` entry below `busy` has settled (states only move 0 → 3 → 1 / 2); below `rest` every one is out. */
  busy: number;
  rest: number;
  /** `Async`s with a fallback constructed outside every boundary. */
  an: number;
  /** The render streams (`renderDerived` with `stream`): a pending `Async` writes its fallback, its content follows the shell. */
  stream: boolean;
  /** The segment whose content is rendering (its synchronous part): `Async`s constructed there are its children. */
  segment: DerivedAsyncState | null;
  /** The segment writer waits for a settled segment. */
  wakeup: (() => void) | null;
  /** The swap add-on (`$rD`) is on the page. */
  addon: boolean;
  /** Shell cache (`server-shell.ts`, DERIVED-C3): the derived half of a stored shell's fill / replay / H-holes hit. */
  readonly shell: DerivedShell;
  /** H-holes hit: boundaries numbered below it are the stored shell's (their keyed state is not this render's). */
  base: number;
  /** H-holes hit: the next `Async` is a retained hole (its unit key and place, as the fill counted them). */
  forced: readonly [b: number, k: number] | null;
  /** Shell cache renders (`options.shell`): keyed signal getter → its signal (the frame watch reads the value). */
  sources: WeakMap<object, () => unknown> | null;
  /** Dependency facts (DERIVED-C4): computeds evaluating, innermost last (their reads become their sources). */
  ev: Src[];
  /** A store was made in this render (store reads are not tracked): no boundary of it defers. */
  stores: boolean;
  /** Creators whose numbered signals some wake key names (tail `c`: their counts, the browser checks its own). */
  counted: Set<Boundary>;
  /** DOM data (DERIVED-C5, manifest `domData`): the lists written from a tape with DOM text slots; null when off. */
  dom: DomList[] | null;
  /** Framework islands (M6-PARITY): lean ones (booted by the bridge's lean boot, shell only), the ids and keys of those
   * the adopt run of their boundary hydrates (tail / patch `i`, fetch-ahead), the shell tail is written. */
  lean: DerivedIsland[];
  adopt: DerivedIsland[];
  tailed: boolean;
  /** Streamed `Suspense`s (DERIVED-GAPS 02): their contents render after the shell, before the tail; null: none claimed. */
  held: HeldSuspenses | null;
  /** Island stylesheet URLs requested in this render. Allocated only by the bridge when its manifest has CSS. */
  islandStyles?: { seen: Set<string>; pending: string[] };
  /** `_rData`'s payload (or its table encoding) and the objects in it, checked as data this render (`propsData`). */
  verified: unknown[] | null;
  /** `_rData`'s payload until `settle` checks it (the first flush that writes records). */
  pending: object | null;
  /** ROW-KEYS: the row being rendered (synchronously, or a slot made in it): its list (null: none), place, state once
   * something asked for it (`liveRow`). */
  rl: RowList | null;
  rk: number;
  rs: Row | null;
  /** FLAT: a keyed list started inside a boundary (`listStart`): the page needs the runtime's lazy rows (manifest `runtime`,
   * not `flat`). */
  listed: boolean;
}

/** H-holes (DERIVED-C3): what a fill's derived recorder retains for hits (`ShellHoles.derived`). */
export interface DerivedSeal {
  /** Boundary id the content of the holes numbers on from. */
  readonly next: number;
  /** Per retained hole (`Async` id order): its unit key and place. */
  readonly holes: readonly (readonly [b: number, k: number])[];
}
/** @internal The shell cache's view of a derived render (`server-shell.ts` calls it through `DerivedRender.shell`). */
export interface DerivedShell {
  /** `shellHook`'s root tail of a derived render: fill (seal / retained holes) or replay (muted); true = written nothing. */
  tail(
    ctx: DerivedRender,
    options: ShellHookOptions,
    recorder: Recorder,
    kept: ShellHole[] | null,
    refused: string | null,
    reset: () => void,
    frameSignals: FrameSignals,
  ): boolean;
  /** Replay: the shell tail writes nothing; its records count as written (the segments number on from them). */
  mute(ctx: DerivedRender): void;
  /** Fill, at the cut: the numbering for H-holes hits, or why not. */
  seal(ctx: DerivedRender): DerivedSeal | string;
  /** H-holes hit: before the holes run (the content numbers on from the fill's shell). */
  begin(ctx: DerivedRender, seal: DerivedSeal): void;
  /** H-holes hit: run hole `i` (`fn` constructs its `Async`) under this render's recorder. */
  hole<T>(ctx: DerivedRender, seal: DerivedSeal, i: number, fn: () => T): T;
  /** Fill, once its holes ended: why hits cannot re-run the holes alone (their content's reads woke shell boundaries). */
  crossed(ctx: DerivedRender, seal: DerivedSeal): string | null;
  /** A keyed signal getter's signal (`_rSig` wraps it), else undefined. */
  source(ctx: DerivedRender, fn: object): (() => unknown) | undefined;
}

/** A pending `Async` of a derived render (wire: `BoundaryTail.a`). */
interface DerivedAsyncState {
  id: number;
  /** The boundary whose unit constructed it (0: none) and its place among that unit's `Async`s with a fallback. */
  b: number;
  k: number;
  /** 0 pending, 1 settled with JSON data (`value`), 2 settled without (the browser renders it), 3 content rendering. */
  state: number;
  value: unknown;
  /** `value` is the resume table encoding of a value that is not JSON data (Date, Map, … : tail entry settled `2`). */
  enc: boolean;
  /** The boundary current where it was constructed; `Async`s constructed while its content renders (`an`: their `k`). */
  at: Boundary | null;
  an: number;
  /** Streamed only: the segment it renders in (written after it), its content's HTML (null: none), written yet. */
  parent: DerivedAsyncState | null;
  /** Streamed: the segments constructed while its content rendered (their parent). */
  kids: DerivedAsyncState[] | null;
  /** Streamed: its pending entry is on the page (a tail / patch shipped it; patches do not repeat it). */
  told: boolean;
  html: string | null;
  out: boolean;
  dispose: (() => void) | null;
  own: (() => void) | null;
}

/** What the derived client needs from the render options. */
export interface DerivedOptions {
  /** `deps`: static import closure per chunk URL (the derived build's manifest): fetch-ahead (`data-fo`) lists them too. */
  manifest?: Partial<ResumeManifest> & { deps?: Record<string, string[]> };
  nonce?: string;
  /** The request's origin (`ResumableOptions.origin`): same-origin `URL` values in `_rData` payloads ship relative. */
  origin?: string;
  /** Fetch-ahead timing (`PreloadOptions`). */
  preload?: PreloadOptions;
  /** `renderDerived` with `stream` (out-of-order streaming): `deadline` stops waiting (the browser renders what is left). */
  stream?: { deadline?: number };
  signal?: AbortSignal;
  variant?: unknown;
}
// The options of the render being started (read once by `createDerived`).
let pending: DerivedOptions | null = null;

const DERIVED = createContext<DerivedRender | null>(null);
/** The boundary whose subtree the renderer is walking (`_rBOut` provides it around the rendered value). */
const CURRENT = createContext<Boundary | null>(null);

/** A fresh derived recorder for one render. */
export function createDerived(): DerivedRender {
  const options = pending;
  pending = null;
  return {
    boundaries: [],
    stack: [],
    off: 0,
    wake: new Map(),
    dirty: new Set(),
    flushed: 0,
    next: 1,
    options,
    events: new Set(),
    keys: {},
    boot: false,
    listen: [],
    clicks: "",
    asyncs: [],
    changed: new Set(),
    ready: [],
    busy: 0,
    rest: 0,
    an: 0,
    stream: !!options?.stream,
    segment: null,
    wakeup: null,
    addon: false,
    shell: SHELL,
    base: 0,
    forced: null,
    sources: options && (options as { shell?: unknown }).shell ? new WeakMap() : null,
    ev: [],
    stores: false,
    counted: new Set(),
    dom: options?.manifest?.domData && derivedDom.api ? [] : null,
    lean: [],
    adopt: [],
    tailed: false,
    held: null,
    verified: null,
    pending: null,
    rl: null,
    rk: 0,
    rs: null,
    listed: false,
  };
}

// ---- Render frame ----
/** Build output the renderers read (`rivet()` plugin `.vite/rivet-resume.json`). */
export interface ResumeManifest {
  hash?: string;
  /** URL whose default export is the `@rivetjs/runtime/dom-derived` instance (`data-rt`). */
  runtime: string;
  /**
   * FLAT (2026-11-05): the list-free copy of `runtime` (`LISTS` folded: no lazy rows), built when the app has lists. The tail
   * names it on a page whose render listed no keyed `<For>` inside a boundary and streams no `Async`. A page evaluates one
   * runtime only: the plugin lists `flat` only when no other chunk holds or imports a runtime module.
   */
  flat?: string;
  /** Boundary name (`<module>#<Name>`) → URL of the chunk exporting the component. */
  symbols: Record<string, string>;
  /**
   * URL of the `@rivetjs/runtime/resume-builtins` chunk (RegExp / URLSearchParams / binary / error / `registerClass`
   * decoders of a `_rData` payload or an `Async` value that is not JSON data). Omitted: the app loads it itself.
   */
  builtins?: string;
  /** URL of the browser's DOM data reader chunk (`dom-data-reader.ts`, DERIVED-C5): the build has a list with DOM slots
   * and `resume.domData` on (the default); a page with `d` entries preloads it (fetch-ahead). */
  domData?: string;
  /** Static import closure per chunk URL: fetch-ahead (`data-fo`) lists it too. */
  deps?: Record<string, string[]>;
  /** Minified chunk sizes per URL. */
  sizes?: Record<string, number>;
  /** Framework island chunk URL per island key (`@rivetjs/bridge` facades: `<module>#<export>`). */
  islands?: Record<string, string>;
  /** CSS closure per framework island key, including static islands (Vite's own chunk CSS + imported chunks). */
  islandCss?: Record<string, string[]>;
  /** Root-relative native module id → CSS closure. Adapters report only the modules their native SSR actually rendered. */
  moduleCss?: Record<string, string[]>;
  /**
   * Lite resume (ZERO LITE-WIRE): the lite runtime (`@rivetjs/runtime/dom-lite` instance) and, per boundary name with a
   * lite residual, its lite entry. A page whose every record is listed (and that holds nothing else for the browser:
   * no island, `Async`, wake list, DOM data, document listener) loads these instead of `runtime` / `symbols`. `props`
   * (JS-DIET-2): the boundary names whose residual reads the record's props (`LiteRec.p`): a `DEMOTED` record of them
   * (props not data, so not on the record) is not lite.
   */
  lite?: { runtime: string; symbols: Record<string, string>; props?: string[] };
  /**
   * Lazy parts (IDLE-PREFETCH): chunk URL → the chunks of the `lazyComponent(() => import(…))` parts its modules import.
   * The parts a page's fetch-ahead list reaches (+ their `deps`) are its later fetch list (tail `data-fl`): fetched after the
   * fetch-ahead list, at idle, so a first interaction that opens one evaluates a module already fetched.
   */
  lazy?: Record<string, string[]>;
  /**
   * ROUTER-PRIME (`rivet({ resume: { ready } })`, set by `rivetRouter()`): `root` = the boundary name of the derived root
   * whose `ready(props)` hook loads modules before its adopt run (the router's `Root`: the shown URL's page module), and
   * per route id (`PreloadOptions.route`) the chunks it loads with their static closures. A page rendered with a `route`
   * listed here adds them to its fetch-ahead list and names the root's record in tail `p`: the loader's prime then runs
   * `ready` too (every module it needs is on the list), so the first event adopts the root in its own task.
   */
  ready?: { root: string; routes: Record<string, string[]> };
}
/**
 * When the browser fetches the page's handler code (tail `data-fo`: the runtime + the chunks of the boundaries that can
 * become live + their static import closures) before the first interaction (ZERO ONDEMAND, loader `data-fw`). Code always
 * loads on intent (pointer down / resting 80 ms, focus, touch, key) at the latest, the whole list at once, and the
 * triggering event replays.
 * - `ahead: "idle"` (default): low-priority modulepreloads in the first idle period after `load`;
 * - `"load"`: right after `load`;
 * - `"intent"` (= `lean: true`): nothing before the first intent: a page nobody touches fetches no JS.
 * Save-Data / 2G connections skip the background fetch. The background fetch also primes (LITE-BOOT): the loader starts
 * the runtime and it loads the listening chunks, so a first event after idle adopts in its own task; no component runs
 * before an event or trigger.
 * The page's lazy parts (manifest `lazy`, tail `data-fl`) follow once the fetch-ahead list has loaded, in the next idle
 * period, at low priority (whenever the fetch-ahead list ran: background or intent; never under Save-Data / 2G).
 */
export interface PreloadOptions {
  ahead?: "idle" | "load" | "intent";
  /** Same as `ahead: "intent"`. */
  lean?: boolean;
  /** ROUTER-PRIME: the page's route id (the router sets it): its manifest `ready.routes` entry joins the fetch-ahead list. */
  route?: string;
  /**
   * @internal COFLAT (router early hints, `earlyHints: { runtime: true }`): told the runtime URL the page boots (its tail's
   * `data-rt`: the full, list-free `flat` or lite runtime), or "" when it boots none, so later responses hint that file.
   */
  runtime?: (url: string) => void;
}
/** Options of resumable server rendering: manifest, CSP nonce, locale variant. */
export interface ResumableOptions {
  signal?: AbortSignal;
  manifest: ResumeManifest;
  /** CSP nonce for the inline loader (and stream) scripts. */
  nonce?: string;
  /** Locale variant index for compiled i18n templates (default 0); see RenderOptions. */
  variant?: number;
  /** Fetch-ahead timing (`PreloadOptions`). */
  preload?: PreloadOptions;
  /** The request's origin: same-origin `URL` values in `_rData` payloads ship relative. */
  origin?: string;
  /** @internal Shell cache (router route rule `shell`, PPR-T3B): built by `@rivetjs/runtime/server-shell` `shellHook`. */
  shell?: ShellHook;
  /** @internal Incremental lists (`@rivetjs/runtime/server-incr` `createIncrCache`) and the request's partition of it. */
  incr?: object;
  incrPartition?: string;
}
/** Options of streaming resumable rendering. */
export interface StreamingResumableOptions extends ResumableOptions {
  /**
   * Out-of-order streaming: a pending `Async` with a fallback writes the fallback first; its content streams after the
   * shell with a boundaries patch. `deadline` (ms from render start, no default) stops waiting: unfinished boundaries
   * continue in the browser (their `load` runs there).
   */
  stream?: { deadline?: number };
}
/** @internal `server-shell.ts`: at the root tail; true = the tail writes nothing (a replay). */
export interface ShellHook {
  tail(recorder: Recorder): boolean;
  /** A streamed top-level `Async` (its props, its root owner) whose compiler fact marks it retainable (`$hole`, PPR-T6). */
  hole?(props: object, owner: Owner | null | undefined): void;
  /** H-holes hit: the request's deferred loader promises per data slot. */
  slots?: readonly (PromiseLike<unknown> | undefined)[];
}
/** @internal One render's frame (`_shellRecorder`). */
export interface Recorder {
  readonly options: Partial<StreamingResumableOptions>;
  /** Row / branch marker ids (`<!--rN[-->…<!--]-->`, the adopt run's anchors). */
  next: number;
  readonly derived: DerivedRender;
  /** Inside an `ErrorBoundary`'s synchronously evaluated content (or a slot / awaited `Async` content made there): `Show`
   * / `Switch` branches render without markers. */
  held: boolean;
}
export type { Recorder as _Recorder };

const store = new AsyncLocalStorage<Recorder>();
/** @internal The running render's frame (shell cache, bridges). */
export const _shellRecorder = (): Recorder | undefined => store.getStore();
/**
 * @internal Bridge hook: the CSP nonce of the current resumable render, sanitised the way the runtime writes it into its own
 * scripts, for framework islands whose inline scripts need it. `undefined` outside a resumable render or without a nonce.
 */
export function _renderNonce(): string | undefined {
  const nonce = store.getStore()?.options.nonce;
  return nonce ? cleanNonce(nonce) : undefined;
}

// A CSP nonce as written into markup: base64 / base64url characters only.
function cleanNonce(nonce: unknown): string {
  return String(nonce).replace(/[^\w+/=-]/g, "");
}
const nonceAttribute = (nonce: unknown): string => (nonce ? ' nonce="' + cleanNonce(nonce) + '"' : "");
// Buffered Suspense contents are inert until their template is swapped. Their styles must be written outside it.
const islandStyleBuffer = new AsyncLocalStorage<boolean>();
/**
 * @internal Register one rendered island's CSS synchronously (static islands included). The returned prefix drains
 * styles before visible markup; a buffered stream patch leaves them queued for its writer, outside the template.
 * No manifest CSS or no resumable render: no allocation/output. No framework/runtime code is added to the client.
 */
export function _renderIslandStyles(key: string, modules?: readonly string[]): ServerValue {
  const ctx = store.getStore()?.derived;
  const manifest = ctx?.options?.manifest;
  const urls = manifest?.islandCss?.[key];
  if (!ctx || (!urls?.length && (!modules?.length || !manifest?.moduleCss))) return null;
  let styles = ctx.islandStyles;
  const add = (entries: readonly string[] | undefined): void => {
    if (!entries?.length) return;
    styles ??= ctx.islandStyles ??= { seen: new Set(), pending: [] };
    for (const url of entries)
      if (!styles.seen.has(url)) {
        styles.seen.add(url);
        styles.pending.push(url);
      }
  };
  add(urls);
  for (const module of modules ?? []) add(manifest?.moduleCss?.[module]);
  if (!styles) return null;
  return () => (islandStyleBuffer.getStore() || segmentStore.getStore() ? null : islandStyleMarkup(ctx));
}
function islandStyleLinks(ctx: DerivedRender): string {
  const styles = ctx.islandStyles;
  if (!styles?.pending.length) return "";
  const nonce = nonceAttribute(ctx.options?.nonce);
  let html = "";
  for (const url of styles.pending) html += '<link rel="stylesheet" href="' + attr(url) + '"' + nonce + ">";
  styles.pending.length = 0;
  return html;
}
function islandStyleMarkup(ctx: DerivedRender): ServerValue {
  const html = islandStyleLinks(ctx);
  return html ? (compiledTemplate([html], []) as unknown as ServerValue) : null;
}
// An effect created during a resumable render re-runs in its own request's async context: a write by another, concurrent
// request (module-level signal) must not run this render's work under that one.
_wrapEffects((fn) => {
  if (store.getStore() === undefined) return fn;
  const snapshot = AsyncLocalStorage.snapshot();
  return () => snapshot(fn);
});
// Server memory (VIRT-LEAK 2026-10-21): a keyed selector read during a render schedules its index fold in a timer; a Node
// timer keeps the async context it was created in, and with it this render's frame. The fold timer is created in the
// context captured here, at module load, outside any render.
const outside = store.exit(() => AsyncLocalStorage.snapshot());
_scheduleFolds((fn) => outside(() => (setTimeout(fn, 0) as unknown as { unref?: () => void }).unref?.()));
// `_rUnrecorded(fn)` (cdk collection build passes, slot probes): `fn` runs outside the frame — no row / branch markers — and
// opens no boundary (ZERO W6: a 1000-row table's build pass opened ~5,000 boundaries the flush then dropped; their markers
// and records never reach the page). Its reads attribute to the boundary around the pass (the collection host), its
// `signal()`s are plain, its client triggers ignored: what the browser does with the same pass (`dom-derived.ts`).
_setUnrecorded((fn) => {
  if (!store.getStore()) return fn();
  const ctx = useContext(DERIVED);
  if (ctx === null) return store.exit(fn);
  ctx.off++;
  try {
    return store.exit(fn);
  } finally {
    ctx.off--;
  }
});

// For rows and Show / Switch branches keep `<!--rN[-->…<!--]-->` markers (the adopt run's anchors); a marker id that
// continues the stride of the two before it is left out (`MARK_CHAIN`).
const REGION = /* @__PURE__ */ _markFragments(["<!--r", "[-->", "<!--]-->"], MARK_CHAIN);
_onBranch((pick, _keyed, render) => {
  const [key, value] = pick();
  const get: ConstantGetter<unknown> = () => value;
  get[CONSTANT] = value;
  const recorder = store.getStore();
  return recorder && !recorder.held ? compiledTemplate(REGION, [recorder.next++, render(key, get)]) : render(key, get);
});
_onForRow((list, item, _key, index, render) => {
  const get: ConstantGetter<unknown> = () => item;
  get[CONSTANT] = item;
  const at: ConstantGetter<number> = () => index;
  at[CONSTANT] = index;
  const recorder = store.getStore();
  if (!recorder) return render(get, at);
  const id = recorder.next++,
    ctx = (list as RowList).x;
  if (ctx === undefined) return compiledTemplate(REGION, [id, render(get, at)]);
  const rl = ctx.rl,
    rk = ctx.rk,
    rs = ctx.rs;
  ctx.rl = list as RowList;
  ctx.rk = index;
  ctx.rs = null;
  try {
    return compiledTemplate(REGION, [id, render(get, at)]);
  } finally {
    ctx.rl = rl;
    ctx.rk = rk;
    ctx.rs = rs;
  }
});
// Content held in place (an `ErrorBoundary`'s content, and the slots / awaited `Async` content made while it evaluates):
// its branches render plainly.
const held =
  <T>(recorder: Recorder, fn: () => T) =>
  (): T => {
    if (store.getStore() !== recorder || recorder.held) return fn();
    recorder.held = true;
    try {
      return fn();
    } finally {
      recorder.held = false;
    }
  };
_onSlot((fn) => {
  const recorder = store.getStore();
  if (recorder === undefined) return fn;
  // Made in a row (ROW-KEYS): rendered later, as part of that row.
  const row = recorder.derived.rl === null ? null : liveRow(recorder.derived);
  if (row !== null) fn = inRow(recorder.derived, row, fn);
  return recorder.held ? held(recorder, fn) : fn;
});
_onAsyncContent(() => {
  const recorder = store.getStore();
  return recorder?.held ? <R>(fn: () => R): R => held(recorder, fn)() : null;
});
_onErrorBoundary(() => {
  const recorder = store.getStore();
  if (!recorder) return null;
  return {
    content<T>(fn: () => T): T {
      const outer = recorder.held;
      recorder.held = true;
      try {
        return fn();
      } finally {
        recorder.held = outer;
      }
    },
    defer: (value) => value,
    fail: () => noop,
    fallback: <T>(fn: () => T): T => fn(),
  };
});

const frame = (options: Partial<StreamingResumableOptions>): Recorder => {
  pending = options as DerivedOptions;
  try {
    return { options, next: 0, derived: createDerived(), held: false };
  } finally {
    pending = null;
  }
};
// The root tail: the boundaries script + loader, unless the shell cache writes nothing (a replay).
// Streamed `Suspense`s (DERIVED-GAPS 02) first: the tail then holds what their contents recorded.
const tailOf = (recorder: Recorder) => (): ServerValue =>
  [
    islandStyleMarkup(recorder.derived),
    recorder.derived.held !== null
      ? heldContents(recorder.derived, () => derivedTail(recorder.derived))
      : recorder.options.shell?.tail(recorder)
        ? null
        : derivedTail(recorder.derived),
  ] as ServerValue;

/**
 * A resumable page as a string (`@rivetjs/runtime/server-resume` `resumableToString`): the content, then the derived tail
 * (`<script type="rivet/boundaries">`) and, with `manifest.runtime`, the inline loader.
 */
export function derivedToString(factory: () => ServerValue, options: Partial<ResumableOptions> = {}): string | Promise<string> {
  const recorder = frame(options);
  return store.run(recorder, () => withDerived(recorder.derived, () => renderToString([factory(), tailOf(recorder)], options)));
}

/** `renderResumable` (`@rivetjs/runtime/server-resume`): streaming twin of `derivedToString`. */
export function renderDerived(
  factory: () => ServerValue,
  writer: { write(chunk: string): unknown },
  options: Partial<StreamingResumableOptions> = {},
): void | Promise<void> {
  const recorder = frame(options),
    ctx = recorder.derived;
  const shell = store.run(recorder, () => withDerived(ctx, () => renderToWriter([factory(), tailOf(recorder)], writer as ServerWriter, options)));
  // Streamed `Async`s (DERIVED-C2): their segments follow the shell (state + loader included), in completion order.
  if (!ctx.stream) return shell;
  return Promise.resolve(shell).then(
    () => segments(ctx, writer),
    (error: unknown) => {
      release(ctx);
      throw error;
    },
  );
}

/**
 * The next top-level boundary listens on the whole document for clicks inside a `match` element (the router's generated
 * server entry, `a[href]`: link clicks anywhere — a document shell's links, content outside the app's markup — are the
 * root `App`'s). Tail `g` + loader `data-g`: such a click is held for that boundary even outside every boundary, and the
 * runtime adopts it before the replay, so its document listener (a `clientEvent`) sees the click. Outside a derived
 * render: nothing.
 */
export function _rListen(match: string): void {
  useContext(DERIVED)?.listen.push(match);
}

/** Run a render with `ctx` as its derived recorder (`_rB` / `_rSig` find it through the owner context). */
export function withDerived<T>(ctx: DerivedRender, fn: () => T): T {
  return provide(DERIVED, ctx, fn);
}

/** The boundary reads attribute to: the innermost body being evaluated, else the subtree being rendered. */
// A streamed segment's content renders under its `Async`'s owner, outside the boundary frame it was constructed in: that
// boundary (DERIVED-C2).
const current = (ctx: DerivedRender): Boundary | null =>
  ctx.stack.length ? ctx.stack[ctx.stack.length - 1]! : (useContext(CURRENT) ?? ctx.segment?.at ?? null);

/** Plain JSON data: primitives, arrays and plain objects of such (no functions, signals, class instances, Dates, Maps). */
// Primitive members are checked inline (no call per number / string; `v - v === 0` is `Number.isFinite` for a number):
// 1000 route rows of 11 numbers 50 -> 28 us per walk (lane SEGMENTS). A hole or an `undefined` member is not data.
export function isData(value: unknown, depth = 0): boolean {
  if (typeof value !== "object") return typeof value === "string" || typeof value === "boolean" || (typeof value === "number" && value - value === 0);
  if (value === null) return true;
  if (depth > 64) return false;
  if (Array.isArray(value)) {
    // Long arrays of deeply frozen data: checked once per element (`server-incr` data memo, lane INCR2).
    if (value.length >= 64 && dataHook !== null) {
      const known = dataHook(value, depth);
      if (known !== undefined) return known;
    }
    for (let i = 0, n = value.length; i < n; i++) {
      const v: unknown = value[i];
      if (typeof v === "number") {
        if (v - v !== 0) return false;
      } else if (typeof v !== "string" && typeof v !== "boolean" && (v === undefined || !isData(v, depth + 1))) return false;
    }
    return true;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  for (const key in value) {
    const v = (value as Record<string, unknown>)[key];
    if (typeof v === "number") {
      if (v - v !== 0) return false;
    } else if (typeof v !== "string" && typeof v !== "boolean" && !(Array.isArray(v) ? leafData(v, depth) : isData(v, depth + 1))) return false;
  }
  return true;
}
// An object member that is an array (a route row's `values`): its primitive elements are checked here, without a call per
// array; the first element that is not one (an object, null, a hole) hands the whole array to `isData` as before. 100 route
// rows `{ id, values: [10 numbers] }`: 3.4 → 2.7 µs per walk (SSR-130).
function leafData(v: unknown[], depth: number): boolean {
  if (depth >= 64 || (v.length >= 64 && dataHook !== null)) return isData(v, depth + 1);
  for (let i = 0, n = v.length; i < n; i++) {
    const x: unknown = v[i];
    if (typeof x === "number") {
      if (x - x !== 0) return false;
    } else if (typeof x !== "string" && typeof x !== "boolean") return isData(v, depth + 1);
  }
  return true;
}

let dataHook: ((value: readonly unknown[], depth: number) => boolean | undefined) | null = null;
/** @internal `server-incr`: the long-array answer of `isData` (undefined: walk it). */
export function _onDataArray(fn: (value: readonly unknown[], depth: number) => boolean | undefined): void {
  dataHook = fn;
}

// An independent boundary's props: data unless a member is not. `_rData`'s payload and its loader results (`ctx.verified`,
// walked a moment before the render) count as checked: the page component's `{ data }` is not walked a second time
// (1000 route rows: one walk per request instead of two, lane SEGMENTS).
function propsData(ctx: DerivedRender, props: object): boolean {
  const ok = ctx.verified;
  if (ok === null || Array.isArray(props)) return isData(props);
  if (props === ok[0]) return true;
  const proto = Object.getPrototypeOf(props);
  if (proto !== Object.prototype && proto !== null) return false;
  for (const key in props) {
    const v = (props as Record<string, unknown>)[key];
    if (!(typeof v === "object" && v !== null && ok.includes(v)) && !isData(v, 1)) return false;
  }
  return true;
}

/**
 * Open a boundary (compiled at the top of an interactive component's body). `flags`: `INDEPENDENT` / `ATTR` from the
 * compiler; an independent boundary whose `props` object is not data is demoted (`DEMOTED`, the flag cleared); `LOAD` /
 * `IDLE` / `VISIBLE` client triggers pass through. `events`: the delegated event types its handlers use (space separated,
 * loader `data-events`); `keys`: the keydown keys its handlers handle (held while cold, tail `k`). `read` (ZERO REGRESS,
 * compiler-set for an independent boundary): the props whose every use is the sole text of an element on a static path
 * from its root element, `"key=path …"` (`compile/derived_read.rs`): the record leaves out a string / number value of
 * them (the browser reads that element's text, `dom-derived.ts` `propsOf`; tail names table `n[i][3]`). Outside a derived
 * render: `null` (every other call takes a null token and does nothing).
 */
export function _rB(name: string, flags: number, props?: object | null, events?: string, keys?: string, read?: string): Boundary | null {
  // ZERO CALLSITE: a `SITE` boundary is independent (and context-free) where its caller marked this props object.
  if (flags & SITE) {
    flags = props !== undefined && props === site ? (flags & ~SITE) | INDEPENDENT | CTXFREE : flags & ~SITE;
    site = undefined;
  }
  const ctx = useContext(DERIVED);
  if (!ctx || ctx.off) return null;
  const parent = current(ctx);
  let keep: object | null = null;
  if (flags & INDEPENDENT) {
    if (props && propsData(ctx, props)) keep = props;
    // A context-free independent component without a props parameter: nothing to ship (the browser passes `{}`).
    else if (!(props === undefined && flags & CTXFREE)) flags = (flags & ~(INDEPENDENT | CTXFREE)) | DEMOTED;
  }
  const boundary: Boundary = {
    id: ctx.next++,
    parent,
    name,
    flags,
    props: keep,
    signals: NO_SIGNALS,
    keys: null,
    attr: null,
    out: false,
    an: 0,
    fo: null,
    fc: null,
    x: ctx,
    made: 0,
    weight: 0,
    mark: 0,
    lists: 0,
  };
  if (events) {
    const parsed = eventsOf(events);
    boundary.ev = parsed[0];
    for (let i = 0; i < parsed[1].length; i++) ctx.events.add(parsed[1][i]!);
  }
  if (keys) ctx.keys[boundary.id] = keys;
  if (read && keep) boundary.read = read;
  if (flags & TRIGGERS) ctx.boot = true;
  ctx.boundaries.push(boundary);
  ctx.stack.push(boundary);
  // Owners the body makes (a `Provider`, a scoped slot) render their lazy content after the body returned, outside the
  // `_rBOut` frame: while the body runs, its owner's context names this boundary (restored at `_rBEnd`), so content those
  // owners render later — an `Async` in a children slot under a provider (DERIVED-C3) — attributes to it, as the browser's
  // adopt run of this boundary's unit counts it.
  const owner = getOwner() as unknown as OwnerFrames | null;
  if (owner) {
    boundary.fo = owner;
    boundary.fc = owner.ctx;
    owner.ctx = { token: CURRENT, value: boundary, up: owner.ctx, owner, memo: null };
  }
  return boundary;
}
const NO_SIGNALS: [key: string, value: () => unknown][] = /* @__PURE__ */ Object.freeze([]) as never;
// `_rB` `events` (a compile-time constant per site) → [its listened types as `ev` holds them, its types for `ctx.events`].
const eventsParsed = new Map<string, [ev: string, types: readonly string[]]>();
function eventsOf(events: string): [ev: string, types: readonly string[]] {
  let parsed = eventsParsed.get(events);
  if (parsed === undefined) {
    let ev = "";
    const types: string[] = [];
    for (const type of events.split(" ")) if (type) ((ev = listenOf(ev, type)), type === "*" || types.includes(type) || types.push(type));
    eventsParsed.set(events, (parsed = [ev, types]));
  }
  return parsed;
}
/** `list` (an `ev` string, "" = none) also listening to `type`; the same string when it already does (no allocation). */
function listenOf(list: string, type: string): string {
  if (list === "*" || list === type) return list;
  if (type === "*" || list === "") return type;
  return hasType(list, type) ? list : list + " " + type;
}
// An `ev` string's types (interned `ev` strings: one split per distinct string).
const evTypes = new Map<string, string[]>();
const typesOf = (ev: string): string[] => {
  let types = evTypes.get(ev);
  if (types === undefined) evTypes.set(ev, (types = ev.split(" ")));
  return types;
};
/** `type` is one of the space separated `list` (no allocation). */
function hasType(list: string, type: string): boolean {
  for (let i = list.indexOf(type); i >= 0; i = list.indexOf(type, i + 1)) {
    const end = i + type.length;
    if ((i === 0 || list.charCodeAt(i - 1) === 32) && (end === list.length || list.charCodeAt(end) === 32)) return true;
  }
  return false;
}
// `_rB` `read` (a compile-time constant per site) → its keys.
const readParsed = new Map<string, readonly string[]>();
const readKeys = (read: string): readonly string[] => {
  let keys = readParsed.get(read);
  if (keys === undefined) readParsed.set(read, (keys = read.split(" ").map((entry) => entry.slice(0, entry.indexOf("=")))));
  return keys;
};
/**
 * ZERO REGRESS: an independent boundary's props as its record ships them — without the `read` keys holding a number or a
 * non-empty string the HTML parser keeps as written (no CR, no NUL): the browser reads those back from the markup, where
 * the server rendered exactly `String(value)` as the element's one text node. The same object when nothing is left out,
 * null when nothing is left.
 */
const readable = (v: unknown): boolean => typeof v === "number" || (typeof v === "string" && v !== "" && v.indexOf("\r") < 0 && v.indexOf("\0") < 0);
function shipped(props: object, read: string): object | null {
  const keys = readKeys(read),
    p = props as Record<string, unknown>;
  // Per read key (the props object's keys are walked only to tell whether any other is left).
  let dropped = 0,
    all = 0;
  for (let i = 0; i < keys.length; i++) if (readable(p[keys[i]!]) && Object.hasOwn(p, keys[i]!)) dropped++;
  if (!dropped) return props;
  for (const _ in p) all++;
  if (all === dropped) return null;
  const out: Record<string, unknown> = {};
  for (const key in p) if (!(keys.includes(key) && readable(p[key]))) out[key] = p[key];
  return out;
}
/** ZERO CALLSITE: the props object `_rS` marked last (one call's argument: the callee's `_rB` reads it first thing). */
let site: object | undefined;
/**
 * ZERO CALLSITE: a call site the build proved (`resume.sites`: data-only props, and no provider of a context the callee's
 * unit reads above it) passes its props object through `_rS`: the callee (a `SITE` boundary) is independent there.
 */
export function _rS<T extends object>(props: T): T {
  site = props;
  return props;
}

/** D5: boundary `b` (its unit) listens to `type` too. */
const listen = (b: Boundary, type: string): void => void (b.ev = listenOf(b.ev ?? "", type));

// `clientEffect` / `clientEvent` / `clientOnly` during a derived render: the open boundary gets the trigger `when` names
// (`interaction` / `media:` have no boundary trigger: the boundary runs at its first use).
_trigger.on = (when, kind) => {
  const ctx = useContext(DERIVED);
  const b = ctx && !ctx.off && current(ctx);
  if (!b || b.id < ctx.base) return;
  const flag =
    when === undefined
      ? kind === ONLY_KIND
        ? VISIBLE
        : IDLE
      : when === "visible"
        ? VISIBLE
        : when === "idle"
          ? IDLE
          : when === "load"
            ? kind === EFFECT
              ? IDLE
              : LOAD
            : 0;
  // `interaction` (and `media:`): the boundary adopts on its first event, whatever its type (D5).
  if (!flag) return listen(b, "*");
  b.flags |= flag;
  ctx.boot = true;
};
// A spread listener prop (`onPointerEnter` forwarded through cdk props): its type, unless the loader delegates it anyway.
const listenerTypes = new Map<string, string>();
_trigger.ev = (key) => {
  // "" = a spread `ref` (any type, `*`).
  let type = key ? listenerTypes.get(key) : "*";
  if (type === undefined) listenerTypes.set(key, (type = /^on(.+?)((?<!Pointer)Capture)?$/.exec(key)![1]!.toLowerCase()));
  const ctx = useContext(DERIVED);
  if (!ctx) return;
  if (type !== "*" && !DEFAULT_TYPES.has(type)) ctx.events.add(type);
  // D5: the unit rendering the spread installs it when adopted (a non-boundary helper's element counts for its boundary).
  const b = current(ctx);
  if (b) listen(b, type);
};

/**
 * D5 (intake 3, ABI 11): an in-place handler of a module function that is no boundary body (a lowercase helper a
 * component calls, e.g. a cdk parts form's `selectParts`, or a non-boundary component), compiled in place of its server slot: the
 * boundary open at render installs that listener when it adopts, so it listens to `type` (`*`: unknown). An empty slot.
 */
export function _rListens(type: string): null {
  const ctx = useContext(DERIVED);
  const b = ctx && !ctx.off && current(ctx);
  // Scroll may be the first interaction and does not bubble. Pointer moves must join a held resize gesture too:
  // capture alone keeps their target stable but cannot queue events the loader does not listen to.
  // Drag and drop (COLD-DND): a drop target's type joins with the rest of the target's events (a sibling handler may be an
  // untyped conditional value); its page then lists the drag source's events too (`dragTypes`). A helper's `dragstart`
  // alone does not: cdk rows have one whether or not they drag. Other helper types keep the default-event wake rule
  // (keyup is paired with its cold keydown in the loader).
  if (b) {
    listen(b, type);
    if (type === "scroll" || type === "pointermove") ctx!.events.add(type);
    else if (DRAG_TARGET.includes(type)) for (let i = 0; i < DRAG_TARGET.length; i++) ctx!.events.add(DRAG_TARGET[i]!);
  }
  return null;
}
/** A drop target's events / a drag source's events (COLD-DND). */
const DRAG_TARGET = ["dragenter", "dragover", "dragleave", "drop"],
  DRAG_SOURCE = ["dragstart", "drag", "dragend"];
/**
 * COLD-DND: a page with a drop target listens to its drags' source events too, so the loader holds a cold drag from its
 * start (cdk rows: an unconditional `dragstart` helper handler, `onDragEnd={dragProps?.onDragEnd}` untyped). A page
 * without one keeps its event types (a drag source alone drops outside the page: nothing of the page replays there).
 */
function dragTypes(events: Set<string>): void {
  for (let i = 0; i < DRAG_TARGET.length; i++)
    if (events.has(DRAG_TARGET[i]!)) {
      for (let j = 0; j < DRAG_SOURCE.length; j++) events.add(DRAG_SOURCE[j]!);
      return;
    }
}

/**
 * A handler of a boundary body whose value the compiler cannot tell is a function (STATIC-ZERO T3: `cond ? f : undefined`,
 * `props.onX`, a hook's destructured handler), compiled in place of the server's evaluation slot: with a function the
 * boundary installs a listener (a conditional boundary keeps its record and listens to `type`, D5; a type the loader does
 * not delegate by default joins `data-events`); without one nothing — a page whose only handlers are absent ships no tail.
 */
export function _rHandler(token: Boundary | null, value: unknown, type?: string): ServerValue {
  if (token && typeof value === "function") {
    token.on = true;
    if (type) {
      if (type !== "*" && !DEFAULT_TYPES.has(type)) useContext(DERIVED)?.events.add(type);
      listen(token, type);
    }
  }
  return omitted(value) as unknown as ServerValue;
}

/**
 * The attribute object of a native spread element written in a conditional boundary's own body (STATIC-ZERO T3, compiled
 * around the object `spreadAttributes` takes): a listener prop holding a function (`<Box onClick={…}>` forwarded through
 * `{...props}`) makes the instance live. Listeners spread by a component that is not a boundary (a cdk hook's handlers
 * inside a static `Link`) do not: that component runs in the browser only when an ancestor adopts.
 */
export function _rHandlers<T extends object>(token: Boundary | null, attrs: T): T {
  if (token && !token.on)
    for (const key in attrs) {
      const third = key.charCodeAt(2);
      if (
        key.charCodeAt(0) === 111 &&
        key.charCodeAt(1) === 110 &&
        third >= 65 &&
        third <= 90 &&
        typeof (attrs as Record<string, unknown>)[key] === "function"
      ) {
        token.on = true;
        break;
      }
    }
  return attrs;
}

/** Close a boundary body (compiled into the body's `finally`): the token leaves the stack, whatever is above it too. */
export function _rBEnd(token: Boundary | null): void {
  if (!token) return;
  const stack = token.x.stack,
    top = stack.length - 1;
  // (LIFO, the common case: the token is on top.)
  const at = top >= 0 && stack[top] === token ? top : stack.lastIndexOf(token);
  if (at < 0) return;
  for (let i = top; i >= at; i--) {
    const b = stack[i]!;
    if (b.fo) b.fo.ctx = b.fc;
    b.fo = b.fc = null;
  }
  stack.length = at;
}

const COMMENTS = /* @__PURE__ */ Object.freeze(["<!--b", "-->", "<!--/b-->"]);
/** `_rBOut` flags (compiler): the returned value holds no lazy part (slot, row, branch, component output rendered later). */
export const NOLAZY = 1;

/**
 * The boundary's rendered value (compiled around every `return` of its body): a scoped record whose content renders
 * under a `CURRENT` frame naming the boundary (reads in lazy slots / rows / branches attribute to it), between
 * `<!--b<id>-->` … `<!--/b-->` unless its element root carries `data-b` (`_rBAttr`).
 */
export function _rBOut(token: Boundary | null, value: ServerValue, flags?: number): ServerValue {
  if (!token) return value;
  token.out = true;
  if (token.attr === null) value = onRoot(token, value);
  // Nothing in it runs code while it renders (a scalar, a compiled template of scalars; `NOLAZY`: the compiler knows the
  // returned value holds no lazy part): no context frame, owner, scope.
  if ((flags !== undefined && flags & NOLAZY) || inert(value)) return token.attr ? value : compiledTemplate(COMMENTS, [token.id, value]);
  let owner = getOwner();
  const content = provide(CURRENT, token, () => {
    owner = getOwner();
    return value;
  });
  const scoped = _scopedRecord(owner, content, () => _dispose(owner)) as unknown as ServerValue;
  return token.attr ? scoped : compiledTemplate(COMMENTS, [token.id, scoped]);
}

// BCHAIN (2026-11-10): a boundary whose output is exactly one element carries its id on that element (`data-b`, the ATTR
// flag) instead of a comment pair — the compiler's ATTR boundaries (`_rBAttr`, every return one native element), and at
// render (`onRoot` / `place`): the value writes one element at its top and nothing else, found through compiled templates
// (their one root element, or their one top-level slot that writes it), arrays and scoped records (`roots` proves the
// rest writes nothing at the top). That element's start tag already holding a `data-b` attribute record (an inner
// boundary with the same root: `return <Inner/>`, a provider around it) → this id joins it after its own
// (`data-b="<inner> … <outer>"`, innermost first); else an attribute slot is spliced in last in its start tag (`rootTag`).
// Values are never mutated: templates and arrays on the path are copied (a module-level constant stays as it is); a scoped
// record (made per call) takes the new value. A chain of same-root boundaries = one attribute instead of a comment pair
// each (ui / cdk: Select's label / trigger / popover anchor parts, every Table cell, Tag, kanban card). The wire stays
// self-describing: an element's `data-b` lists the boundaries whose output it is, innermost first; a page mixes both forms
// freely. Not for a name with a lite residual (`manifest.lite`): a residual compiled without ATTR walks from the opener.
function onRoot(token: Boundary, value: ServerValue): ServerValue {
  if (value === null || typeof value !== "object") return value;
  const lite = token.x.options?.manifest?.lite;
  if (lite !== undefined && lite.symbols[token.name] !== undefined) return value;
  const out = place(token, value, 0);
  if (out === null) return value;
  token.flags |= ATTR;
  return out as ServerValue;
}
// `value` with `token`'s id on its one root element (`token.attr` set), else null (not proven: nothing changed).
function place(token: Boundary, value: unknown, depth: number): unknown {
  if (value === null || typeof value !== "object" || depth > 16) return null;
  if (Array.isArray(value)) {
    const at = only(value.length, (i) => value[i], depth);
    if (at < 0) return null;
    const r = place(token, value[at], depth + 1);
    if (r === null) return null;
    const copy = value.slice();
    copy[at] = r;
    return copy;
  }
  if ((value as { [SCOPED]?: true })[SCOPED] === true) {
    const r = place(token, (value as { value: unknown }).value, depth + 1);
    if (r === null) return null;
    (value as { value: unknown }).value = r;
    return value;
  }
  if ((value as { [COMPILED]?: true })[COMPILED] !== true || (value as { [VARIANTS]?: unknown })[VARIANTS] !== undefined) return null;
  const t = value as unknown as TemplateRecord,
    fragments = t.fragments;
  // (An inner boundary's comment pair: not one element.)
  if (fragments === COMMENTS) return null;
  let tp = tops.get(fragments);
  if (tp === undefined) tops.set(fragments, (tp = top(fragments)));
  if (tp === null) return null;
  // (`at0`: the slots written at the template's top level.)
  const slots = t.slots,
    at0 = tp.slots;
  if (tp.els === 0) {
    const at = only(at0.length, (i) => slots[at0[i]!], depth);
    if (at < 0) return null;
    const r = place(token, slots[at0[at]!], depth + 1);
    if (r === null) return null;
    const copy = slots.slice();
    copy[at0[at]!] = r as ServerValue;
    return compiledTemplate(fragments, copy);
  }
  if (tp.els !== 1) return null;
  for (let i = 0; i < at0.length; i++) if (roots(slots[at0[i]!], depth + 1) !== 0) return null;
  const at = rootTag(fragments);
  if (at === null) return null;
  // The start tag's slots (before the fragment holding its `>`): an inner boundary's `data-b` there takes this id too;
  // the page's own `data-b` attribute (not a boundary's) keeps the comments.
  for (let i = 0; i < at[1]; i++) {
    const a = slots[i] as unknown as AttributeRecord | null;
    if (a !== null && typeof a === "object" && (a as { [ATTRIBUTE]?: true })[ATTRIBUTE] === true && a.name === "data-b") {
      if (!OWN.has(a)) return null;
      (a as { value: unknown }).value = a.value + " " + token.id;
      token.attr = a;
      return value;
    }
  }
  const copy = slots.slice();
  copy.splice(at[1], 0, own(token) as unknown as ServerValue);
  return compiledTemplate(at[0], copy);
}
// The one entry of `n` that writes one element at the top while the others write nothing there, else -1.
function only(n: number, get: (i: number) => unknown, depth: number): number {
  let at = -1;
  for (let i = 0; i < n; i++) {
    const c = roots(get(i), depth + 1);
    if (c === 0) continue;
    if (c !== 1 || at >= 0) return -1;
    at = i;
  }
  return at;
}
/** Fragments that write one element at the top and nothing else → the fragments with an attribute slot at the end of
 * its start tag, and that slot's index; else null. Scanned once per fragments array. */
const rootTags = new WeakMap<readonly string[], readonly [readonly string[], number] | null>();
function rootTag(fragments: readonly string[]): readonly [readonly string[], number] | null {
  const hit = rootTags.get(fragments);
  if (hit !== undefined) return hit;
  let r: readonly [readonly string[], number] | null | false = null;
  const t = tops.get(fragments) ?? top(fragments);
  tops.set(fragments, t);
  if (t !== null && t.els === 1 && t.slots.length === 0) {
    // The root opens first (`top`: nothing but elements at the top); its start tag ends at the first `>` outside quotes
    // (slots before it are attribute slots of that tag).
    let quote = "";
    for (let f = 0; f < fragments.length && r === null; f++) {
      const s = fragments[f]!;
      for (let i = f === 0 ? 1 : 0; i < s.length; i++) {
        const c = s[i]!;
        if (quote) c === quote && (quote = "");
        else if (c === '"' || c === "'") quote = c;
        else if (c === ">") {
          const end = s[i - 1] === "/" ? i - 1 : i,
            out = fragments.slice(0, f);
          out.push(s.slice(0, end), s.slice(end));
          for (let k = f + 1; k < fragments.length; k++) out.push(fragments[k]!);
          // (A static `data-b` of the page's own in the start tag: not ours to join, keep the comments.)
          r = /\sdata-b\s*=/.test(out.slice(0, f + 1).join("")) ? false : [Object.freeze(out), f];
          break;
        }
      }
    }
  }
  if (r === false) r = null;
  rootTags.set(fragments, r);
  return r;
}
/** @internal Test hook: `rootTag` (`tests/derived-bchain-browser.test.ts`). */
export const _rootTag = rootTag;

// A scalar, or a compiled template whose slots are scalars / attribute records of scalars (the boundary's own element:
// `<div data-b class={c()}>{text()}</div>` once evaluated); collection build passes return null.
function inert(value: ServerValue): boolean {
  if (value === null || typeof value !== "object") return typeof value !== "function";
  if ((value as { [COMPILED]?: true })[COMPILED] !== true) return false;
  const slots = (value as unknown as TemplateRecord).slots;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i] as unknown;
    if (slot === null || typeof slot !== "object") {
      if (typeof slot === "function") return false;
      continue;
    }
    if ((slot as { [ATTRIBUTE]?: true })[ATTRIBUTE] !== true) return false;
    const v = (slot as AttributeRecord).value;
    if (typeof v === "function" || (v !== null && typeof v === "object")) return false;
  }
  return true;
}

/** `data-b="<id>"` on the boundary's element root (an attribute slot the compiler writes into the root's start tag). */
export function _rBAttr(token: Boundary | null): ServerValue {
  if (!token) return null;
  return own(token) as unknown as ServerValue;
}
// A boundary's `data-b` record (`OWN`: the ones a chain may join, never the page's own `data-b` attribute).
const OWN = new WeakSet<object>();
function own(token: Boundary): AttributeRecord {
  const a = (token.attr = _attributeRecord("data-b", "" + token.id, "html"));
  OWN.add(a);
  return a;
}

// Its wire key (`key`, a repeat in the same unit `key#2`, `key#3`, …). A unit registers a handful of keys: counted by a scan
// of its list (no Map per boundary); a unit holding many counts by a Map. Made in a row of one of the unit's lists
// (ROW-KEYS, `rowOf`): `key@<row path>`, repeats counted in that row — the browser adopts a lazy row in a run of its own,
// which counts from 1 (before, the server counted across the rows: the second row took the first row's value).
function register(owner: Boundary, key: string, value: () => unknown, flags?: number, init?: unknown): string {
  let list = owner.signals;
  if (list === NO_SIGNALS) owner.signals = list = [];
  let n = 1;
  const row = owner.x.rl === null ? null : rowOf(owner),
    keys = owner.keys;
  if (row !== null) {
    const counts = row.keys;
    if (counts === null) row.keys = key;
    else if (typeof counts === "string") (row.keys = new Map([[counts, 1]])).set(key, (n = counts === key ? 2 : 1));
    else counts.set(key, (n = (counts.get(key) ?? 0) + 1));
  } else if (keys !== null) keys.set(key, (n = (keys.get(key) ?? 0) + 1));
  else {
    for (let i = 0; i < list.length; i++) {
      const e = list[i]![0];
      if (e === key || (e.length > key.length && e.charCodeAt(key.length) === 35 && e.startsWith(key))) n++;
    }
    if (list.length >= 8) {
      const counts = (owner.keys = new Map<string, number>());
      for (let i = 0; i < list.length; i++) {
        const e = list[i]![0],
          at = e.indexOf("#"),
          base = at < 0 ? e : e.slice(0, at);
        counts.set(base, (counts.get(base) ?? 0) + 1);
      }
      counts.set(key, n);
    }
  }
  const base = row === null ? key : key + "@" + rowPath(row),
    k = n > 1 ? base + "#" + n : base;
  // `LIT` / `DOMREAD`: the init rides along (identity-compared at the flush); DEV snapshots a `LIT` object init to catch
  // in-place mutation.
  list.push(
    !(flags! & (LIT | DOMREAD))
      ? [k, value]
      : DEV && flags! & LIT && init !== null && typeof init === "object"
        ? [k, value, init, JSON.stringify(init)]
        : [k, value, init],
  );
  return k;
}

// ---- Row keys (ROW-KEYS, 2026-10-29) ----
// The browser adopts a list's rows lazily, each in a run of its own (`dom-derived.ts` `materialiseRow`), and its boundary's
// run skips them: keyed state made in a row is named by the row's place — `<list>_<row>` per level (`<row>` alone for a
// unit's first list), `.` between nested rows' levels — and counted per row; the unit's own keys never count a row's. A
// list's place: the `<For>`s started before it in the same unit, in that row (else outside every row of it), counted at
// the For's start as the browser counts its `_for` calls. The row being rendered is render state (`ctx.rl` / `rk`, set
// around each row's synchronous render: no allocation per row); a slot made in a row renders later, after the row
// returned, re-entering it (`_onSlot`). Its state (`Row`) is made once something in it asks (`liveRow`).
/** A list started in a boundary's unit (`_onForList`): its rows' path before the row's place (the enclosing row's path +
 * ".", then `<j>_` for the unit's list `j` > 0). */
interface RowList {
  b: Boundary;
  at: string;
  x: DerivedRender;
}
/** A row's state: its lists so far and its keys (none, its first — most rows register one —, then counts by key). */
interface Row {
  l: RowList;
  k: number;
  lists: number;
  keys: string | Map<string, number> | null;
}
const NOT_LISTED = /* @__PURE__ */ Object.freeze({});
const liveRow = (ctx: DerivedRender): Row => (ctx.rs ??= { l: ctx.rl!, k: ctx.rk, lists: 0, keys: null });
/** The row (of one of `owner`'s lists) being rendered, else null: a row of an outer boundary's list is not this unit's. */
const rowOf = (owner: Boundary): Row | null => (owner.x.rl !== null && owner.x.rl.b === owner ? liveRow(owner.x) : null);
const rowPath = (row: Row): string => row.l.at + row.k;
/** A For of a derived render starts (`_onForList`, `_rFor`): its place in the current boundary's unit, else not listed. */
function listStart(): object {
  const ctx = useContext(DERIVED),
    b = ctx && current(ctx);
  if (!ctx || !b || b.id < ctx.base || ctx.off) return NOT_LISTED;
  const parent = rowOf(b),
    j = parent === null ? b.lists++ : parent.lists++;
  ctx.listed = true;
  return { b, at: (parent === null ? "" : rowPath(parent) + ".") + (j ? j + "_" : ""), x: ctx };
}
_onForList(listStart);
/** `fn` (a slot made in `row`) runs in that row. */
const inRow =
  <T>(ctx: DerivedRender, row: Row, fn: () => T) =>
  (): T => {
    const rl = ctx.rl,
      rk = ctx.rk,
      rs = ctx.rs;
    ctx.rl = row.l;
    ctx.rk = row.k;
    ctx.rs = row;
    try {
      return fn();
    } finally {
      ctx.rl = rl;
      ctx.rk = rk;
      ctx.rs = rs;
    }
  };

function wake(ctx: DerivedRender, id: string, reader: number): void {
  let set = ctx.wake.get(id);
  if (!set) ctx.wake.set(id, (set = new Set()));
  if (!set.has(reader)) {
    set.add(reader);
    ctx.dirty.add(id);
  }
}

/**
 * Keyed state (compiled from `signal(init)` in a resume module): the signal, registered on the boundary whose body is
 * evaluating (its value ships in the tail); a tracked read by another boundary adds that boundary to the key's wake
 * list. Outside a boundary (module level, a static component): a plain signal.
 */
export function _rSig<T>(key: string, init?: T, options?: EqualsOptions<T>, flags?: number): Signal<T> {
  const s = signal(init as T, options);
  const ctx = useContext(DERIVED);
  const owner = ctx && current(ctx);
  // (An H-holes hit's content outside a child boundary: the stored shell's boundary, not this render's — never registered;
  // a discarded pass: plain.)
  if (!ctx || !owner || owner.id < ctx.base || ctx.off) return s;
  const src: Src = { c: owner, n: -1, k: register(owner, key, s, flags, init), x: ctx, s: null, r: null, z: 0, g: s };
  owner.weight++;
  const get = tracked<T>(src);
  ctx.sources?.set(get, s);
  return get;
}
// A tracked signal getter: `srcRead` bound to its source, `set` / `update` methods shared by all (as the base signal's: called
// on the getter), no closures per signal.
function srcRead(this: Src): unknown {
  note(this);
  return this.g!();
}
function srcSet(this: Tracked, value: unknown): unknown {
  const src = this[SRC]!;
  wrote(src);
  return (src.g as Signal<unknown>).set(value);
}
function srcUpdate(this: Tracked, fn: (value: unknown) => unknown): unknown {
  const src = this[SRC]!;
  wrote(src);
  return (src.g as Signal<unknown>).update(fn);
}
function tracked<T>(src: Src): Signal<T> {
  const get = srcRead.bind(src) as unknown as Signal<T> & Tracked;
  get.set = srcSet as Signal<T>["set"];
  get.update = srcUpdate as Signal<T>["update"];
  get[SRC] = src;
  return get;
}

/** Keyed store (compiled from `createStore(init)`): registered like `_rSig` (value = `read(store)` at the flush); reads
 * through `read` / `at` are not wake-tracked in M2 (a store-reading boundary materialises on its own events only). */
export function _rSigStore<T extends object>(key: string, init: T, flags?: number): Store<T> {
  const store = createStore(init);
  const ctx = useContext(DERIVED);
  const owner = ctx && current(ctx);
  // Store reads are not tracked (M2): a render holding one defers nothing (DERIVED-C4).
  if (ctx) ctx.stores = true;
  if (ctx && owner && owner.id >= ctx.base && !ctx.off) register(owner, key, () => read(store), flags, init);
  return store;
}

// ---- Dependency facts (DERIVED-C4, 2026-10-21) ----
// The browser adopts a heavy dependent boundary (a cdk collection host: its build pass runs in both adopt runs) after its
// parent at idle, not with it, when every reactive source its subtree read from outside is named — the derived build
// routes `@rivetjs/reactivity`'s `signal` / `computed` / `selector` (and `/store`'s `createStore`) of every module but the
// runtime's own through `_dsignal` / `_dcomputed` / `_dselector` / `_dstore` (`server-derived-reactivity.ts`; the Vite plugin's
// derived alias). A plain signal made in a unit is numbered there (`made`, in creation order, outside build passes /
// computeds / streamed content — the browser's adopt run numbers its own the same way and checks the count, tail `c`); a
// read by a boundary outside the maker's subtree adds the reader to the wake list `"<maker>.$<n>"` (a write in the browser
// adopts the readers first, as for keyed signals). Marks (`mark`): `EAGER` — something made in the subtree was read outside
// it (it escaped), or the subtree wrote a source made outside it: the boundary adopts with its parent; `MOD` — the subtree
// read a source no wake key can name (module level, another render, a build pass): any such write in the browser adopts it
// first. Computed reads stand for their sources (recorded while they evaluate); a store in the render defers nothing.
/** A reactive source made through the derived alias: maker, number (-1: none), keyed wake id, render, computed sources;
 * the last boundary whose read was noted and (computeds) how many sources it had then — a read again by the same boundary
 * notes nothing new (DERIVED-C5: 1000 rows reading one host signal paid the walk + wake key per read, +27 % server CPU). */
interface Src {
  c: Boundary | null;
  n: number;
  k: string | null;
  x: DerivedRender | null;
  s: Set<Src> | null;
  r: Boundary | null;
  z: number;
  /** Its wake key (keyed: `"<maker id>.<key>"`, numbered: `"<maker id>.$<n>"`), built on the first cross read. */
  w?: string;
  /** The base signal / computed getter it tracks. */
  g: (() => unknown) | null;
}
const EAGER_MARK = 1,
  MOD_MARK = 2,
  /** Sources a subtree makes before it is worth adopting on its own (a cdk ListBox host: 15, a Table 30+). */
  DEFER_WEIGHT = 8;
/** A tracked getter's source (a property, not a WeakMap: no ephemeron per signal for the collector). */
const SRC = Symbol();
type Tracked = { [SRC]?: Src };
/** A store was made outside every render (module level): its reads are not tracked, nothing defers. */
let moduleStores = false;
/** `b` is `a` or inside its subtree. */
const within = (a: Boundary, b: Boundary | null): boolean => {
  for (let x = b; x !== null; x = x.parent) if (x === a) return true;
  return false;
};
/** Mark `from` and its ancestors up to (not including) the first one whose subtree holds `stop` (null: all of them). */
function markUp(from: Boundary, stop: Boundary | null, bit: number): void {
  for (let x: Boundary | null = from; x !== null && !(stop !== null && within(x, stop)); x = x.parent) x.mark |= bit;
}
/** A tracked read of `src`: inside a computed's evaluation one of its sources, else the current boundary's. */
function note(src: Src): void {
  const ctx = src.x ?? useContext(DERIVED);
  if (ctx === null) return;
  const ev = ctx.ev;
  if (ev.length) return void (ev[ev.length - 1]!.s ??= new Set()).add(src);
  const r = current(ctx);
  if (r === null) return;
  if (r.flags & COND && !r.hot && changes(ctx, src, r, 0)) r.hot = true;
  if (r !== src.c && (src.r !== r || (src.s !== null && src.z !== src.s.size))) cross(ctx, src, r, 0);
}
/**
 * `src` can change from outside `r`'s subtree: a signal made outside it (another boundary, module level, another render),
 * or a computed over such a source. A computed whose sources are all constant (cdk render props over literal props) or
 * made inside `r`'s subtree does not make `r` live (a write to those comes from a handler inside, whose boundary is kept).
 */
function changes(ctx: DerivedRender, src: Src, r: Boundary, depth: number): boolean {
  if (src.x !== ctx) return true;
  if (src.s === null) return src.c === null || !within(r, src.c);
  if (depth >= 32) return true;
  for (const t of src.s) if (changes(ctx, t, r, depth + 1)) return true;
  return false;
}
function cross(ctx: DerivedRender, src: Src, r: Boundary, depth: number): void {
  if (src.r === r && (src.s === null || src.z === src.s.size)) return;
  src.r = r;
  if (src.s !== null) src.z = src.s.size;
  const c = src.x === ctx ? src.c : null;
  if (src.s !== null) {
    // A computed: its sources, read now by `r` (cached reads ran nothing).
    if (src.x !== ctx) return markUp(r, null, MOD_MARK);
    if (depth < 32) for (const t of src.s) if (t.c !== r) cross(ctx, t, r, depth + 1);
    if (c !== null && !within(r, c) && !within(c, r)) markUp(c, r, EAGER_MARK);
    return;
  }
  if (c === null) return markUp(r, null, MOD_MARK);
  if (src.k !== null && c !== r) wake(ctx, (src.w ??= c.id + "." + src.k), r.id);
  if (within(r, c)) return;
  if (!within(c, r)) markUp(c, r, EAGER_MARK);
  if (src.k !== null) return;
  if (src.n < 0) return markUp(r, c, MOD_MARK);
  wake(ctx, (src.w ??= c.id + ".$" + src.n), r.id);
  ctx.counted.add(c);
}
/** A write while the server renders: a boundary writing a source made outside its subtree adopts with its parent. */
function wrote(src: Src): void {
  const ctx = useContext(DERIVED);
  const w = ctx && current(ctx);
  if (w === null || (src.x === ctx && src.c !== null && within(w, src.c))) return;
  markUp(w, src.x === ctx ? src.c : null, EAGER_MARK);
}
function made(ctx: DerivedRender | null, s: Src): void {
  const c = s.c;
  if (ctx === null || c === null) return;
  c.weight++;
  if (s.s === null && !_tracking() && ctx.segment === null && _shellRecorder() !== undefined) s.n = c.made++;
}
/** Derived alias of `signal` (DERIVED-C4): the signal, its reads and writes noted while a derived render runs. */
export function _dsignal<T>(init?: T, options?: EqualsOptions<T>): Signal<T> {
  const s = signal(init as T, options);
  const ctx = useContext(DERIVED);
  const src: Src = { c: ctx && current(ctx), n: -1, k: null, x: ctx, s: null, r: null, z: 0, g: s };
  made(ctx, src);
  const get = tracked<T>(src);
  ctx?.sources?.set(get, s);
  return get;
}
/** Derived alias of `computed` (DERIVED-C4): its reads while it evaluates become its sources; a read of it reads them. */
export function _dcomputed<T>(fn: () => T, options?: EqualsOptions<T>): () => T {
  const ctx = useContext(DERIVED);
  const src: Src = { c: ctx && current(ctx), n: -1, k: null, x: ctx, s: new Set(), r: null, z: 0, g: null };
  made(ctx, src);
  const base = computed(
    ctx === null
      ? fn
      : () => {
          ctx.ev.push(src);
          try {
            return fn();
          } finally {
            ctx.ev.pop();
          }
        },
    options,
  ) as () => T;
  src.g = base;
  const get = srcComputed.bind(src) as unknown as (() => T) & Tracked;
  get[SRC] = src;
  return get;
}
function srcComputed(this: Src): unknown {
  const value = this.g!();
  note(this);
  return value;
}
/** Derived alias of `selector` (DERIVED-C4): a key read reads its source (the selector caches it). */
export function _dselector<T, K = T, R = boolean>(
  source: () => T,
  fn?: (key: K, value: T) => R,
  options?: { keys?: (next: T, previous: T) => Iterable<K> | null | undefined },
): (key: K) => R {
  const tracked = (source as Tracked)[SRC] ? source : _dcomputed(source);
  const src = (tracked as Tracked)[SRC]!;
  const read = selector(tracked, fn, options);
  return (key) => {
    note(src);
    return read(key);
  };
}
/** Derived alias of `createStore` (DERIVED-C4): store reads are not tracked, so a render holding one defers nothing. */
export function _dstore<T extends object>(init: T): Store<T> {
  const ctx = useContext(DERIVED);
  if (ctx) ctx.stores = true;
  else moduleStores = true;
  return createStore(init);
}
// A `Router` level renders here (generated route modules, `derived-eager.ts`): its swap and revived loads are the page
// load's, so this boundary and its ancestors adopt with their parents.
_onEager(() => {
  const ctx = useContext(DERIVED),
    r = ctx && current(ctx);
  if (r) markUp(r, null, EAGER_MARK);
});
_onWeak(() => {
  const ctx = useContext(DERIVED),
    r = ctx && current(ctx);
  if (r) r.weak = true;
});
// ---- Framework islands (M6-PARITY, `@rivetjs/bridge`) ----
// A hydrated island with plain JSON props rendered in the shell boots through the bridge's lean boot (its records + boot
// script before the boundaries tail): the Rivet runtime never runs for it. Any other one (live / callback props, Rivet
// slot content, `intent`, or first rendered in a streamed segment) is hydrated by the adopt run of the boundary rendering
// it (`dom-derived.ts` island holes): that boundary gets the island's trigger (`load` / `only` → LOAD, `visible` → VISIBLE,
// else IDLE: the bridge driver applies the policy itself once adopted) and tail / patch `i` names the island. Outside every
// boundary such an island cannot hydrate (dev warning).
const ISLAND_WHEN: Record<string, number> = { load: LOAD, only: LOAD, visible: VISIBLE };
_onIsland((entry) => {
  const ctx = useContext(DERIVED);
  if (!ctx) return false;
  const values = entry.values();
  entry.props = typeof values === "string" ? null : values;
  if (entry.props !== null && !ctx.tailed) return (ctx.lean.push(entry), true);
  const at = current(ctx);
  if (at === null) {
    if (warned.size < 64 && !warned.has(entry.key)) {
      warned.add(entry.key);
      console.warn(
        "[rivet:bridge] island " +
          entry.key +
          " does not hydrate on the derived model: its props need the Rivet runtime and no interactive component renders it",
      );
    }
    return true;
  }
  at.flags |= entry.on === undefined ? IDLE : (ISLAND_WHEN[entry.on] ?? IDLE);
  ctx.boot = true;
  ctx.adopt.push(entry);
  // `visible` (user ruling 2026-10-27): no idle fetch-ahead of its chunk; the bridge's boot fetches it once the island
  // nears the viewport (a prefetch-only lean record, `props` null), the adopt run hydrates it when visible.
  if (entry.on === "visible" && !ctx.tailed) ctx.lean.push(entry);
  return true;
});
/** Some `Async` is pending or rendering its content (scans on from the last pending one: no rescan of settled entries). */
function loading(ctx: DerivedRender): boolean {
  const list = ctx.asyncs;
  for (; ctx.busy < list.length; ctx.busy++) {
    const state = list[ctx.busy]!.state;
    if (state === 0 || state === 3) return true;
  }
  return false;
}
/** Flush: `DEFER` / `MOD` on the dependent boundaries whose subtree is closed and heavy enough (`flags`), creator counts. */
function deferFlags(ctx: DerivedRender, from: number): void {
  if (ctx.stores || moduleStores || ctx.sources !== null || (ctx.stream && loading(ctx))) return;
  const list = ctx.boundaries;
  // Subtree weights, bottom-up over this flush's boundaries only (a boundary's subtree was opened after it; each boundary is
  // flushed once): `weight` holds its subtree's from here on.
  for (let i = list.length - 1; i >= from; i--) {
    const b = list[i]!;
    if (b.parent !== null) b.parent.weight += b.weight;
  }
  for (let i = from; i < list.length; i++) {
    const b = list[i]!;
    if (b.parent === null || !b.out || b.flags & (INDEPENDENT | TRIGGERS) || b.mark & EAGER_MARK || b.weight < DEFER_WEIGHT) continue;
    b.flags |= DEFER | (b.mark & MOD_MARK ? MOD : 0);
  }
}

// ---- Streamed holes (DERIVED-C2, 2026-10-21) ----
// An `Async` with a fallback whose load is pending writes `<!--a<id>-->…<!--/a-->` around its output and an entry in the
// tail / patch (`BoundaryTail.a`): the boundary whose unit constructed it and its place `k` among that unit's `Async`s
// with a fallback (the browser's adopt run counts them the same way and turns that one into a hole), then its value once
// settled. Not streaming (`derivedToString`, `renderDerived` without `stream`): the content renders in place, the value is
// in the shell's tail. Streaming: the fallback renders in place; once the load settles the content renders as a segment
// (`<template data-a>` + `<script type="rivet/boundaries" data-patch>` + `$rD(id)`, the swap add-on `DERIVED_STREAM`
// first) after the shell, its boundaries numbered on from the shell's, in completion order (a nested one after the
// segment holding it). The browser swaps the content in and adopts it with the value (`dom-derived.ts` async holes); a
// value that is not JSON data, a failed load or a stream cut by `deadline` leaves it to the browser (its load runs there).
// Ruling (DERIVED-C2): the hole is keyed by (boundary, k), not by a marker id the client cannot know before aligning — the
// adopt run must decide hole vs plain `Async` while probing, before it sees the server's nodes.
const ASYNC = /* @__PURE__ */ Object.freeze(["<!--a", "-->", "<!--/a-->"]);
const NONE: unique symbol = Symbol();
const noop = (): void => {};
const prior = _asyncHook();
_onAsync(() => {
  const ctx = useContext(DERIVED);
  return ctx ? derivedAsync(ctx) : prior ? prior() : null;
});
// An app `<Async>` without a fallback function (M6-PARITY task 4): awaited in place as before, now between its markers
// with its value in the tail, so the browser adopts its content instead of loading again.
_onUserAsync(() => {
  const ctx = useContext(DERIVED);
  return ctx ? derivedAsync(ctx) : null;
});
// `resource()` (M6-PARITY task 3): its state ships as a keyed value `$r` of the boundary whose body made it (in creation
// order; the browser's adopt run numbers its own the same way and binds the seed, so it does not load again). A Suspense
// build discarded because a read was pending (`server-resource.ts` `build`) drops what it recorded: its boundaries, the
// `Async` places and keyed values it counted — the build that renders numbers them again, as the browser's single run does.
interface DerivedMark {
  ctx: DerivedRender;
  next: number;
  n: number;
  asyncs: number;
  an: number;
  at: Boundary | null;
  atAn: number;
  seg: DerivedAsyncState | null;
  segAn: number;
  signals: number;
  made: number;
  held: number;
}
_onDerivedResource({
  seed(get) {
    const ctx = useContext(DERIVED);
    const owner = ctx && current(ctx);
    if (!ctx || !owner || owner.id < ctx.base) return;
    register(owner, "$r", () => {
      const seed = get();
      if (isData(seed)) return seed;
      // Not JSON data (a Date / Map / … value or source key, DERIVED-GAPS 03): the seed as its resume table `j`, decoded with
      // the decoder the router's generated `Root` installs (else, or not encodable, the browser loads it: `x`).
      const j = encodeTable(ctx, seed);
      return j ? { j } : { x: 1 };
    });
  },
  mark() {
    const ctx = useContext(DERIVED);
    if (!ctx) return null;
    const at = current(ctx),
      seg = ctx.segment;
    return {
      ctx,
      next: ctx.next,
      n: ctx.boundaries.length,
      asyncs: ctx.asyncs.length,
      an: ctx.an,
      at,
      atAn: at?.an ?? 0,
      seg,
      segAn: seg?.an ?? 0,
      signals: at?.signals.length ?? 0,
      made: at?.made ?? 0,
      held: ctx.held?.items.length ?? 0,
    } satisfies DerivedMark;
  },
  cut(mark) {
    const m = mark as DerivedMark,
      ctx = m.ctx;
    for (let i = m.n; i < ctx.boundaries.length; i++) delete ctx.keys[ctx.boundaries[i]!.id];
    ctx.boundaries.length = m.n;
    ctx.next = m.next;
    for (let i = m.asyncs; i < ctx.asyncs.length; i++) ctx.changed.delete(ctx.asyncs[i]!);
    ctx.asyncs.length = m.asyncs;
    if (ctx.busy > m.asyncs) ctx.busy = m.asyncs;
    if (ctx.rest > m.asyncs) ctx.rest = m.asyncs;
    // Streamed Suspenses the discarded build claimed: their contents never render (the build that renders claims again).
    const held = ctx.held;
    if (held && held.items.length > m.held) {
      if (held.from > m.held) held.from = m.held;
      for (const h of held.items.splice(m.held)) {
        if (h.self !== null && held.by.get(h.self) === h) held.by.delete(h.self);
        ((h.done = true), heldDispose(h));
      }
    }
    ctx.an = m.an;
    if (m.seg) m.seg.an = m.segAn;
    const at = m.at;
    if (at) {
      at.an = m.atAn;
      if (at.signals.length !== m.signals) at.signals.length = m.signals;
      // (Counts again from its list on the next registration.)
      at.keys = null;
      at.made = m.made;
    }
  },
});
function derivedAsync(ctx: DerivedRender): AsyncStream {
  // Constructed while another `Async`'s content renders, in that content's own unit (not in a boundary body inside it):
  // keyed by that `Async` (`-id`: the browser adopts its content as a unit of its own and counts there).
  const seg = ctx.segment,
    at = current(ctx),
    by = seg && at === seg.at ? seg : at,
    forced = ctx.forced;
  // An H-holes hit re-runs a retained hole: its key and place are the fill's (the shell's counters are not re-run).
  ctx.forced = null;
  // (No segment and no boundary — an `Async` outside every boundary: `by` and `seg` are both null — keys at the page.)
  const b = forced ? forced[0] : seg && by === seg ? -seg.id : (at?.id ?? 0),
    k = forced ? forced[1] : by ? by.an++ : ctx.an++;
  let entry: DerivedAsyncState | null = null;
  return {
    defer(loaded, success, failure, fallback, owner, _abort, own, _prepare, hole) {
      const a: DerivedAsyncState = (entry = {
        id: ctx.asyncs.length + 1,
        b,
        k,
        state: 0,
        value: undefined,
        enc: false,
        at,
        an: 0,
        parent: seg,
        kids: null,
        told: false,
        html: null,
        out: false,
        dispose: null,
        own,
      });
      // No fallback to stream first (an app `Async` without one): awaited in place, also while streaming. Inside a
      // `Suspense` too: the Suspense streams (or not) for all of its parts (DERIVED-GAPS 02), as the browser reveals them.
      const inplace = !ctx.stream || typeof fallback !== "function" || useContext(_SUSPENSE) !== null;
      if (ctx.stream && inplace) a.out = true;
      ctx.asyncs.push(a);
      if (seg) (seg.kids ??= []).push(a);
      ctx.changed.add(a);
      // Shell cache fill (H-holes): a streamed top-level boundary the compiler marked `$hole` may be retained.
      if (hole && ctx.stream && !seg && ctx.sources) _shellRecorder()?.options.shell?.hole?.(hole, owner);
      // In place: the content renders where the boundary is (its `Async`s constructed meanwhile are its own).
      const inside = (fn: () => unknown): ServerValue => {
        const outer = ctx.segment;
        ctx.segment = a;
        try {
          return fn() as ServerValue;
        } finally {
          ctx.segment = outer;
        }
      };
      if (inplace)
        return compiledTemplate(ASYNC, [
          a.id,
          loaded.then(
            (value) => ((a.html = ""), settled(ctx, a, value), inside(() => success(value))),
            (cause) => (settled(ctx, a, NONE), inside(() => failure(cause))),
          ),
        ]);
      const content = (outcome: () => unknown, value: unknown): void => {
        const outer = ctx.segment;
        ctx.segment = a;
        a.state = 3;
        let html: string | Promise<string> | null;
        try {
          // (In `segmentStore`: a `Suspense` its traversal constructs renders in place — its markers are not in the shell.)
          html = segmentStore.run(a, () =>
            renderToString(
              _scopedRecord(owner ?? null, outcome() as ServerValue, noop) as unknown as ServerValue,
              {
                signal: ctx.options?.signal,
                variant: ctx.options?.variant,
              } as never,
            ),
          );
        } catch (error) {
          if (DEV) console.warn("[rivet] streamed content failed on the server; the browser renders it:", error);
          html = null;
        } finally {
          ctx.segment = outer;
        }
        Promise.resolve(html).then(
          (text) => ((a.html = text), settled(ctx, a, value)),
          (error) => {
            if (DEV) console.warn("[rivet] streamed content failed on the server; the browser renders it:", error);
            a.html = null;
            settled(ctx, a, NONE);
          },
        );
      };
      loaded.then(
        (value) => content(() => success(value), value),
        (cause) => content(() => failure(cause), NONE),
      );
      return compiledTemplate(ASYNC, [a.id, fallback()]);
    },
    release(dispose) {
      // Rendered in place (no stream, or no fallback to stream): its content is in the shell already.
      if (!entry || !ctx.stream || entry.out) return dispose();
      entry.dispose = dispose;
    },
  };
}
function settled(ctx: DerivedRender, a: DerivedAsyncState, value: unknown): void {
  if (value === NONE || a.html === null) a.state = 2;
  else if (isData(value)) ((a.state = 1), (a.value = value));
  else {
    // Not JSON data (a Date, Map, URL, registerClass instance, …): its resume table (`_rData`'s wire, decoded by the
    // decoder the router's generated `Root` installs); what the table cannot encode, or what needs the built-in decoders'
    // chunk, renders in the browser (settled 0) as before.
    const encoded = encodeTable(ctx, value);
    if (encoded) ((a.state = 1), (a.value = encoded), (a.enc = true));
    else a.state = 2;
  }
  ctx.changed.add(a);
  if (ctx.stream && !a.out) heapPush(ctx.ready, a);
  const wake = ctx.wakeup;
  ctx.wakeup = null;
  wake?.();
}
// After the shell: each settled segment whose parent is out, then wait; at the deadline the rest continue in the browser.
async function segments(ctx: DerivedRender, writer: { write(chunk: string): unknown }): Promise<void> {
  const options = ctx.options,
    signal = options?.signal,
    deadline = options?.stream?.deadline,
    nonce = nonceAttribute(options?.nonce),
    open = "<script" + nonce + ">";
  let expired = false;
  const timer = deadline == null ? null : setTimeout(() => ((expired = true), ctx.wakeup?.()), Math.max(0, deadline));
  const chunk = (a: DerivedAsyncState): string => {
    let out = islandStyleLinks(ctx) + (ctx.addon ? "" : ((ctx.addon = true), open + DERIVED_STREAM + "</script>"));
    if (a.state === 1 || a.html !== null) out += '<template data-a="' + a.id + '">' + (a.html ?? "") + "</template>";
    return out + derivedPatch(ctx, a.id) + open + "$rD(" + a.id + ")</script>";
  };
  // An unfinished load may never settle after the request closes. Wake the segment wait so its
  // abort check releases the detached Async owners without depending on that load.
  const aborted = () => ctx.wakeup?.();
  signal?.addEventListener("abort", aborted, { once: true });
  try {
    for (;;) {
      if (signal?.aborted) return;
      const next = nextSegment(ctx);
      if (next) {
        next.out = true;
        ctx.changed.add(next);
        // Its settled children can go next (each settled one was queued, but waited for its parent).
        if (next.kids) for (const k of next.kids) if (!k.out && (k.state === 1 || k.state === 2)) heapPush(ctx.ready, k);
        await writer.write(chunk(next));
        continue;
      }
      const list = ctx.asyncs;
      while (ctx.rest < list.length && list[ctx.rest]!.out) ctx.rest++;
      if (ctx.rest === list.length) return;
      if (expired) {
        const left = list.slice(ctx.rest).filter((a) => !a.out);
        for (const a of left) ((a.out = true), (a.state = 2), (a.html = null), ctx.changed.add(a));
        await writer.write(chunk(left[0]!));
        return;
      }
      await new Promise<void>((resolve) => (ctx.wakeup = resolve));
    }
  } finally {
    signal?.removeEventListener("abort", aborted);
    if (timer) clearTimeout(timer);
    release(ctx);
  }
}
// The earliest registered settled segment whose parent is out (the first `asyncs` entry that is, as a scan from the start
// finds it): every one that became so was queued when it settled or its parent was written; stale entries (written,
// discarded by a `cut`, or a parent not out yet: queued again with it) leave the heap here.
function nextSegment(ctx: DerivedRender): DerivedAsyncState | null {
  const heap = ctx.ready;
  while (heap.length) {
    const a = heap[0]!;
    if (!a.out && (a.state === 1 || a.state === 2) && (!a.parent || a.parent.out) && ctx.asyncs[a.id - 1] === a) return a;
    heapPop(heap);
  }
  return null;
}
function heapPush(heap: DerivedAsyncState[], a: DerivedAsyncState): void {
  let i = heap.length;
  heap.push(a);
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p]!.id <= a.id) break;
    heap[i] = heap[p]!;
    i = p;
  }
  heap[i] = a;
}
function heapPop(heap: DerivedAsyncState[]): void {
  const last = heap.pop()!,
    n = heap.length;
  if (!n) return;
  let i = 0;
  for (;;) {
    let c = 2 * i + 1;
    if (c >= n) break;
    if (c + 1 < n && heap[c + 1]!.id < heap[c]!.id) c++;
    if (heap[c]!.id >= last.id) break;
    heap[i] = heap[c]!;
    i = c;
  }
  heap[i] = last;
}
// The stream is over: every streamed boundary's root goes (its content rendered, or it never will).
function release(ctx: DerivedRender): void {
  if (ctx.held) for (const h of ctx.held.items) heldDispose(h);
  for (const a of ctx.asyncs) {
    const dispose = a.dispose ?? a.own;
    a.dispose = a.own = null;
    try {
      dispose?.();
    } catch {}
  }
}

// ---- Streamed Suspense (DERIVED-GAPS 02, 2026-10-28) ----
// A streaming render (`renderDerived` with `stream`) claims each `Suspense` with a fallback constructed in the shell (not in
// an `ErrorBoundary`'s content, a shell cache render, or a streamed `Async`'s segment). One whose parts are still loading
// once its content is constructed (`inside.p`: an `Async` below — awaited in place inside it — or a `resource` it reads)
// writes its fallback between `<!--sN-->` / `<!--/s-->` (rendered plainly: no records — it never reaches the tail); its
// content renders after the shell, in document order (an inner one after the content holding it), each written as
// `<template data-s="N">` + `$rS(N)` (the swap add-on `SUSPENSE_SWAP` once, before the first): the template's nodes replace the fallback
// and both markers go, so the page is the one an in-place render writes. The boundaries tail follows the last of them:
// it holds what the contents recorded, settled — the browser adopts the page as it adopts the in-place render (no hole,
// no wire change); before the tail the page is plain HTML (nothing to resume yet, as before: an in-place render sent
// nothing until then). `stream.deadline` (ms from the first claim) stops waiting: the contents not written by then stay
// fallbacks, and the unit holding one renders in the browser (its resources load there).
interface HeldSuspense {
  id: number;
  value: unknown;
  owner: Owner | null | undefined;
  /** The enclosing Suspense's pending flag where it was claimed (null: none), and its own. */
  parent: object | null;
  self: object | null;
  dispose: Disposer | null;
  own: Disposer | null;
  /** Written, dropped or abandoned. */
  done: boolean;
  written: boolean;
}
interface HeldSuspenses {
  items: HeldSuspense[];
  /** Ids given (a discarded build's claims leave theirs unused). */
  n: number;
  /** Claims are taken until the last content is written. */
  open: boolean;
  addon: boolean;
  start: number;
  /** Every item below `from` is done; `by`: each claim's pending flag → its item (the first claimed with it). */
  from: number;
  by: Map<object, HeldSuspense>;
}
const SUSPENDED = /* @__PURE__ */ Object.freeze(["<!--s", "-->", "<!--/s-->"]);
/** The swap add-on of streamed Suspense contents (inline, once per page). */
export const SUSPENSE_SWAP =
  '(function(){const d=document;window.$rS=i=>{const a=d.currentScript,t=a.previousElementSibling,w=d.createTreeWalker(d.body,128);let n,l=0;for(;(n=w.nextNode())&&n.data!="s"+i;);for(let x=n&&n.nextSibling;x;){const p=x.nextSibling,c=x.nodeType==8?x.data:"";if(/^s\\d+$/.test(c))l++;else if(c=="/s"&&!l--){x.before(t.content);x.remove();n.remove();break}x.remove();x=p}t.remove();a.remove()}})();';
// A streamed segment's content renders in this store: a `Suspense` constructed there stays in place (its markers would
// reach the page after the tail).
const segmentStore = new AsyncLocalStorage<DerivedAsyncState>();
_onSuspense(() => {
  const ctx = useContext(DERIVED);
  if (ctx === null || !ctx.stream || ctx.off || (ctx.held !== null && !ctx.held.open) || segmentStore.getStore() !== undefined) return null;
  const recorder = store.getStore();
  if (recorder === undefined || recorder.held || recorder.options.shell) return null;
  const parent = useContext(_SUSPENSE);
  let item: HeldSuspense | null = null;
  return {
    defer(value, fallback, owner, own, inside) {
      const held: HeldSuspenses = (ctx.held ??= { items: [], n: 0, open: true, addon: false, start: Date.now(), from: 0, by: new Map() });
      const claimed: HeldSuspense = { id: ++held.n, value, owner, parent, self: inside, dispose: null, own, done: false, written: false };
      held.items.push((item = claimed));
      if (!held.by.has(inside)) held.by.set(inside, claimed);
      // The fallback renders plainly (no boundary, keyed state or marker of this render): it leaves before the tail.
      const html = store.exit(() =>
        provide(DERIVED, null, () => renderToString(fallback(), { signal: ctx.options?.signal, variant: ctx.options?.variant } as never)),
      );
      const id = item.id;
      return typeof html === "string" ? rawHtml(id, html) : (html.then((text) => rawHtml(id, text)) as unknown as ServerValue);
    },
    release(dispose) {
      if (item === null || item.done) return dispose();
      item.dispose = dispose;
    },
  };
});
const rawHtml = (id: number, html: string): ServerValue =>
  compiledTemplate([SUSPENDED[0] + id + SUSPENDED[1] + html + SUSPENDED[2]], []) as unknown as ServerValue;
function heldDispose(h: HeldSuspense): void {
  const dispose = h.dispose ?? h.own;
  h.dispose = h.own = null;
  try {
    dispose?.();
  } catch {}
}
// The next content to write: the first claimed one (creation order) whose Suspense is in the page — in the shell (no
// claimed Suspense around it, or one rendered in place) or in a content written already. One whose enclosing content
// was dropped is dropped.
function nextHeld(held: HeldSuspenses): HeldSuspense | null {
  for (let again = true; again;) {
    again = false;
    const items = held.items;
    while (held.from < items.length && items[held.from]!.done) held.from++;
    for (let i = held.from; i < items.length; i++) {
      const h = items[i]!;
      if (h.done) continue;
      const around = h.parent === null ? undefined : held.by.get(h.parent);
      if (around === undefined || around.written) return h;
      if (around.done) ((h.done = true), heldDispose(h), (again = true));
    }
  }
  return null;
}
// The contents, one at a time (their traversal numbers as the in-place render's would), then `rest` (the tail). Their roots
// go with the stream's (`release`): the tail reads what they recorded.
const LATE = /* @__PURE__ */ Symbol();
function heldContents(ctx: DerivedRender, rest: () => ServerValue): ServerValue {
  const held = ctx.held!,
    options = ctx.options,
    signal = options?.signal,
    deadline = options?.stream?.deadline,
    nonce = nonceAttribute(options?.nonce);
  let timer: ReturnType<typeof setTimeout> | null = null,
    late: Promise<typeof LATE> | null = null;
  if (deadline != null) late = new Promise((resolve) => (timer = setTimeout(() => resolve(LATE), Math.max(0, deadline - (Date.now() - held.start)))));
  const end = (): ServerValue => {
    held.open = false;
    if (timer) clearTimeout(timer);
    for (const h of held.items) h.done = true;
    return rest();
  };
  const step = (): ServerValue => {
    const h = signal?.aborted ? null : nextHeld(held);
    if (h === null) return end();
    h.done = true;
    let html: string | Promise<string>;
    try {
      html = islandStyleBuffer.run(true, () =>
        renderToString(_scopedRecord(h.owner ?? null, h.value, noop) as unknown as ServerValue, { signal, variant: options?.variant } as never),
      );
    } catch (error) {
      if (DEV) console.warn("[rivet] Suspense content failed on the server; its fallback stays:", error);
      return step();
    }
    // A content that fails stays its fallback (the unit holding it renders in the browser).
    const out =
      typeof html === "string"
        ? html
        : html.then(undefined, (error) => {
            if (DEV) console.warn("[rivet] Suspense content failed on the server; its fallback stays:", error);
            return null;
          });
    return Promise.resolve(late ? Promise.race([out, late]) : out).then((text) => {
      if (text === LATE) return end();
      if (text === null) return step();
      h.written = true;
      const swap = held.addon ? "" : ((held.addon = true), "<script" + nonce + ">" + SUSPENSE_SWAP + "</script>");
      return [
        compiledTemplate(
          [islandStyleLinks(ctx) + swap + '<template data-s="' + h.id + '">' + text + "</template><script" + nonce + ">$rS(" + h.id + ")</script>"],
          [],
        ),
        step,
      ] as unknown as ServerValue;
    }) as unknown as ServerValue;
  };
  return step();
}

// ---- Route payload (DERIVED-S, 2026-10-21) ----
// The router's generated server entry passes its `Root` props payload through `_rData`: plain JSON data stays as it is (the
// tail's one `JSON.stringify`); anything else the resume table encodes — Date, Map, Set, BigInt, undefined, NaN / ±Infinity,
// -0, URL, cycles / shared references, RegExp, URLSearchParams, binary, errors, `registerClass` instances — ships as the
// table `{ t, r }` (the router's data-endpoint wire, `encodeData`), decoded by the generated browser `Root` (`createDecoder`);
// RegExp / URLSearchParams / binary / errors / registered classes need `@rivetjs/runtime/resume-builtins`: the payload then
// names its chunk (`x` = manifest `builtins`, as the data endpoint does) and `Root.ready` loads it as a module script (a
// bundled `import()` of the side-effect module would be dropped: the package is `sideEffects: false`). What the table cannot encode (functions, symbols, promises, other class instances — `static [revive]`
// needs a class symbol, which the derived model has not) warns RV2107 once per message and the payload is kept as is:
// `Root` is demoted (no props), the page renders but does not resume.
const warned = new Set<string>();
// The `registerClass` hooks of `value`'s own class (the first own `constructor` on its chain), as server-resume finds them.
function hooksOf(value: object): ClassHooks | undefined {
  const registry = (globalThis as { [_CLASSES]?: ClassRegistry })[_CLASSES]?.of;
  if (registry === undefined || typeof value === "function" || Array.isArray(value)) return undefined;
  for (let p = Object.getPrototypeOf(value); p !== null && p !== Object.prototype; p = Object.getPrototypeOf(p))
    if (Object.hasOwn(p, "constructor")) return registry.get((p as { constructor: object }).constructor);
  return undefined;
}
function registered(value: object, ref: (value: unknown) => number): TableEntry | undefined {
  const hooks = hooksOf(value);
  if (hooks === undefined) return undefined;
  const write = hooks.serialize ?? (value as { [serialize]?: () => unknown })[serialize];
  if (typeof write !== "function")
    throw new TypeError(typeName(value) + " is not serializable: registerClass `" + hooks.id + "` has no serialize hook and the instance no [serialize]()");
  return { cls: hooks.id, a: [ref(hooks.serialize ? hooks.serialize(value) : (write as () => unknown).call(value))], rv: 1 };
}
const opaque = (value: object): boolean => hooksOf(value) !== undefined;
/** A wire-encoded route payload (`_rData`): the resume table and its root reference. */
export interface EncodedData {
  t: TableEntry[];
  r: number;
  /** The built-in decoders' chunk (manifest `builtins`) when the table holds built-in entries. */
  x?: string;
}
// A settled `Async` value that is not JSON data as its resume table (no warning: the hole then renders in the browser).
function encodeTable(ctx: DerivedRender, value: unknown): EncodedData | null {
  try {
    const encoder = createEncoder({ special: registered, opaque, origin: ctx.options?.origin });
    const r = encoder.ref(value);
    return _builtinKinds(encoder.table) ? null : { t: encoder.table, r };
  } catch {
    return null;
  }
}
// The payload, its object members and their object elements (the router's `d`: one loader result each), at most 32.
function checked(payload: object): unknown[] {
  const out: unknown[] = [payload];
  for (const key in payload) {
    const v = (payload as Record<string, unknown>)[key];
    if (typeof v !== "object" || v === null) continue;
    if (out.length < 32) out.push(v);
    if (Array.isArray(v)) for (let i = 0; i < v.length && out.length < 32; i++) if (typeof v[i] === "object" && v[i] !== null) out.push(v[i]);
  }
  return out;
}
/**
 * Router ABI (generated `entry.server.tsx`, derived model): the `Root` boundary's route payload as `Root` props can carry it —
 * `payload` itself when it is JSON data, else its resume table encoding (`EncodedData`), else (RV2107 warning) `payload`.
 * Under a derived render the payload is returned as is and checked at the first flush that writes records (`settle`): a page
 * none of whose records ships (a renders-only route: no tail) never walks its route data (ROWS-SSR: `/page` 100 rows ~4 µs).
 */
export function _rData<T extends object>(payload: T): T | EncodedData {
  const ctx = useContext(DERIVED);
  if (!ctx) return payloadData(payload, undefined) ?? payload;
  ctx.verified = checked(payload);
  ctx.pending = payload;
  return payload;
}
/** The route payload as data (itself), its resume table, or null (RV2107 warned: not encodable). */
function payloadData<T extends object>(payload: T, ctx: DerivedRender | undefined): T | EncodedData | null {
  if (isData(payload)) return payload;
  try {
    const options = ctx?.options;
    const encoder = createEncoder({ special: registered, opaque, origin: options?.origin });
    const r = encoder.ref(payload),
      x = _builtinKinds(encoder.table) ? options?.manifest?.builtins : undefined;
    return x ? { t: encoder.table, r, x } : { t: encoder.table, r };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    if (warned.size < 64 && !warned.has(reason)) {
      warned.add(reason);
      console.warn(
        "[RV2107] Route data cannot resume (derived model): " +
          reason +
          ". The page renders but does not resume. Return JSON data, Date / Map / Set / BigInt / URL values, or instances of a class registered with registerClass(…) from loaders.",
      );
    }
    return null;
  }
}
/**
 * `_rData`'s deferred check, before the first flush that writes records: JSON data → nothing to do (`_rB` took the payload
 * and its loader results as checked). Otherwise the records this flush writes get what an eager check gave them: a props
 * value that is the payload becomes its table encoding, and every independent boundary's props are checked against that
 * (`propsData`: a loader result that is not data demotes its page; a payload that cannot be encoded demotes `Root`).
 */
function settle(ctx: DerivedRender): void {
  const payload = ctx.pending!;
  ctx.pending = null;
  const data = payloadData(payload, ctx);
  if (data === payload) return;
  ctx.verified = data === null ? null : [data];
  for (let i = ctx.flushed; i < ctx.boundaries.length; i++) {
    const x = ctx.boundaries[i]!;
    let props = x.props as Record<string, unknown> | null;
    if (!(x.flags & INDEPENDENT) || props === null) continue;
    if (data !== null && !Array.isArray(props))
      for (const key in props) if (props[key] === payload) (props === x.props && (props = { ...props }), (props[key] = data));
    if (propsData(ctx, props)) x.props = props;
    else ((x.flags = (x.flags & ~(INDEPENDENT | CTXFREE)) | DEMOTED), (x.props = null));
  }
}

// ---- Derived rows (DERIVED-S, 2026-10-21) ----
// A keyed `<For>` the derived server target list-mounts (`$list: [plan, each]`, the plain server's FLATTEN-CMP-3 row
// plan) calls `_rFor` instead of `For`. Under a derived render its rows are written from ONE list tape — the plan with the
// row region markers folded into its first / last fragment (`<!--r[-->…<!--]-->`: the derived client claims row groups by
// balance, never by id) — so byte writers take the WebAssembly row emitter (`_listRows`) as plain server lists do, instead
// of one row record + template record + REGION record per row through the resume row hook (`forRow`). Outside a derived
// render (or without a list mount): the ordinary `For`. Same evaluation order as `For` under the row hook: `each`, every
// `by`, then the rows in order under the For's root.
const ROW = /* @__PURE__ */ Object.freeze(["<!--r[-->", "<!--]-->"]);
const rowPlans = new WeakMap<ListPlan, ListPlan>(),
  barePlans = new WeakMap<ListPlan, boolean>();
// MARKERS (2026-11-06): a plan proven to render exactly one root element (`oneRoot`) writes its rows bare — the row is its
// element, the derived client claims an element at a list's top level as one row group (`dom-derived.ts` `groupsOf` /
// `claim`, `dom-lite-list.ts`). A 1,000-row page: 2,000 comment nodes (17 KB) less to parse, and a filter that drops 900
// rows removes 900 nodes, not 2,700. Any other plan keeps its row region markers, and so does an incremental list (`$incr`):
// `server-incr` writes its cached rows marked, so its cold render (no cache, a cache miss) must write the same bytes.
function rowPlan(plan: ListPlan, incr: boolean): ListPlan {
  if (!incr) {
    let bare = barePlans.get(plan);
    if (bare === undefined) barePlans.set(plan, (bare = oneRoot(plan)));
    if (bare) return plan;
  }
  let marked = rowPlans.get(plan);
  if (marked === undefined) {
    const fragments = plan.fragments.slice(),
      last = fragments.length - 1;
    fragments[0] = "<!--r[-->" + fragments[0];
    fragments[last] = fragments[last] + "<!--]-->";
    rowPlans.set(plan, (marked = { fragments: Object.freeze(fragments), attributes: plan.attributes, bytes: null, fixed: 0, rows: plan.rows }));
  }
  return marked;
}
// Elements without an end tag, and those whose content is raw text (a `<` there is no tag: not scanned, never proven).
const VOID_TAG = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i,
  RAW_TAG = /^(?:script|style|textarea|title|xmp|iframe|noembed|noframes|noscript|plaintext)$/i;
/**
 * The plan renders exactly one root element whatever its slots hold: its fragments open one element first, close it last,
 * and every value slot (child or attribute; a flattened child's OPEN / CLOSE bounds write nothing) sits inside that
 * element's start tag or content. No text, comment (a boundary's `<!--bN-->`, a region marker) or second element at the
 * top. Conservative: anything the scan does not recognise (raw text elements, an unterminated comment) is not proven.
 */
function oneRoot(plan: Pick<ListPlan, "fragments" | "attributes">): boolean {
  const fragments = plan.fragments,
    slots = plan.attributes;
  // depth: open elements; tag: inside a start tag (its name), quote: inside a quoted attribute value; done: root closed.
  let depth = 0,
    tag: string | null = null,
    quote = "",
    done = false;
  for (let f = 0; f < fragments.length; f++) {
    if (f > 0 && typeof slots[f - 1] !== "number" && (done || (tag === null && depth === 0))) return false;
    const s = fragments[f]!;
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!;
      if (tag !== null) {
        if (quote) c === quote && (quote = "");
        else if (c === '"' || c === "'") quote = c;
        else if (c === ">") {
          const name = tag;
          tag = null;
          if (RAW_TAG.test(name)) return false;
          if (VOID_TAG.test(name) || s[i - 1] === "/") depth === 0 && (done = true);
          else depth++;
        }
        continue;
      }
      if (c !== "<") {
        if (depth === 0) return false;
        continue;
      }
      if (s.startsWith("<!--", i)) {
        const end = s.indexOf("-->", i + 4);
        if (depth === 0 || end < 0) return false;
        i = end + 2;
      } else if (s[i + 1] === "/") {
        const end = s.indexOf(">", i);
        if (end < 0 || depth === 0) return false;
        i = end;
        if (--depth === 0) done = true;
      } else {
        const m = /^<([A-Za-z][^\s/>]*)/.exec(s.slice(i, i + 64));
        if (m === null || done) return false;
        tag = m[1]!;
        i += m[0].length - 1;
      }
    }
  }
  return done && tag === null && depth === 0;
}
/** @internal Test hook: `oneRoot` over a plan (`tests/derived-rows.test.ts`). */
export const _oneRoot = oneRoot;

// UIROWS (2026-11-10): rows a For renders through the resume row hook (no list mount: a component or a fragment as the row
// — every cdk / ui collection item) are written bare when EVERY row's rendered value writes exactly one element at the
// top (`roots`, checked on the values after the last row: all rows or none, a list never mixes). The wire rule is
// MARKERS': an element at a list's top level is one row. The row's marker id was taken (`recorder.next`): the browser
// never reads row ids, the chain only writes the next marker's id. A ui ListBox / Table / GridList row: 2 comment nodes
// and ~17 B less per row.
_onForRowsDone((rows) => {
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] as TemplateRecord | null;
    if (r === null || typeof r !== "object" || r.fragments !== REGION || roots(r.slots[1], 0) !== 1) return;
  }
  for (let i = 0; i < rows.length; i++) rows[i] = (rows[i] as TemplateRecord).slots[1];
});
const VARIANTS = Symbol.for("rivet.variants");
/** A template's top level: its own elements there, and the slots it writes there (their values decide the rest). */
interface Top {
  els: number;
  slots: number[];
}
const tops = new WeakMap<readonly string[], Top | null>();
/**
 * The number of elements `value` writes at its top level when it writes nothing else there (no text, comment, raw text
 * element), else -1. Recognised: nothing (null / undefined / boolean / ""), arrays, scoped records (their value), template
 * records (fragments scanned once, `top`; slots at their top level counted the same way). Anything else — text, a function
 * or promise rendered later, a list tape, a translated template, marker fragments, an unknown record — is not proven.
 */
function roots(value: unknown, depth: number): number {
  if (value == null || typeof value === "boolean" || value === "") return 0;
  if (typeof value !== "object" || depth > 24) return -1;
  if (Array.isArray(value)) {
    let n = 0;
    for (let i = 0; i < value.length; i++) {
      const c = roots(value[i], depth + 1);
      if (c < 0) return -1;
      n += c;
    }
    return n;
  }
  const v = value as { [SCOPED]?: true; [TEMPLATE]?: true; value?: unknown; fragments?: readonly string[]; slots?: readonly unknown[] };
  if (v[SCOPED] === true) return roots(v.value, depth + 1);
  if (v[TEMPLATE] !== true || (v as { [VARIANTS]?: unknown })[VARIANTS] !== undefined) return -1;
  const fragments = v.fragments!;
  let t = tops.get(fragments);
  if (t === undefined) tops.set(fragments, (t = top(fragments)));
  if (t === null) return -1;
  let n = t.els;
  for (let i = 0; i < t.slots.length; i++) {
    const c = roots(v.slots![t.slots[i]!], depth + 1);
    if (c < 0) return -1;
    n += c;
  }
  return n;
}
// `oneRoot`'s scan over a template's fragments: elements opened at the top, the slots written there (between elements; a
// slot inside a start tag or an element's content writes nothing at the top). Null: text / a comment at the top, raw
// text elements, marker fragments, anything unrecognised.
function top(fragments: readonly string[]): Top | null {
  if ((fragments as { [MARK]?: number })[MARK] !== undefined) return null;
  const slots: number[] = [];
  let depth = 0,
    tag: string | null = null,
    quote = "",
    els = 0;
  for (let f = 0; f < fragments.length; f++) {
    if (f > 0) {
      if (quote) return null;
      if (tag === null && depth === 0) slots.push(f - 1);
    }
    const s = fragments[f]!;
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!;
      if (tag !== null) {
        if (quote) c === quote && (quote = "");
        else if (c === '"' || c === "'") quote = c;
        else if (c === ">") {
          const name = tag;
          tag = null;
          if (RAW_TAG.test(name)) return null;
          if (!VOID_TAG.test(name) && s[i - 1] !== "/") depth++;
        }
        continue;
      }
      if (c !== "<") {
        if (depth === 0) return null;
        continue;
      }
      if (s.startsWith("<!--", i)) {
        const end = s.indexOf("-->", i + 4);
        if (depth === 0 || end < 0) return null;
        i = end + 2;
      } else if (s[i + 1] === "/") {
        const end = s.indexOf(">", i);
        if (end < 0 || depth === 0) return null;
        i = end;
        depth--;
      } else {
        const m = /^<([A-Za-z][^\s/>]*)/.exec(s.slice(i, i + 64));
        if (m === null) return null;
        if (depth === 0) els++;
        tag = m[1]!;
        i += m[0].length - 1;
      }
    }
  }
  return depth === 0 && tag === null ? { els, slots } : null;
}
/** @internal Test hook: `roots` over a server value (`tests/derived-row-hook-bare.test.ts`). */
export const _roots = (value: unknown): number => roots(value, 0);
type ForProps = Parameters<typeof For>[0];
const noRow = (): never => {
  throw new Error("unreachable");
};
// Test hook: false sends every `_rFor` through `For` (the resume row hook's per-row records), the pre-DERIVED-S path.
let tapeRows = true;
/** Test hook (internal): derived list rows from one tape on / off for the rest of the process (`tests/derived-rows.test.ts`). */
export function _setDerivedRows(enabled: boolean): void {
  tapeRows = enabled;
}
/** Compiler ABI (derived server target): a list-mounted `<For>` (`$list`). */
export function _rFor(props: ForProps): ServerValue {
  const $list = props.$list,
    ctx = useContext(DERIVED);
  if ($list === undefined || !tapeRows || !ctx) return For(props) as unknown as ServerValue;
  let owner = getOwner();
  const root = createRoot(() => {
    owner = getOwner();
    return derivedRows(props, $list, ctx);
  });
  return _scopedRecord(owner, root.value, root.dispose) as unknown as ServerValue;
}
function derivedRows(props: ForProps, $list: NonNullable<ForProps["$list"]>, ctx: DerivedRender): unknown {
  const { each, by, children } = props;
  // Its place among the unit's lists (ROW-KEYS), first: as `For` counts it.
  const listed = listStart();
  const items = typeof each === "function" ? (each as () => readonly unknown[])() : each;
  if (!Array.isArray(items)) throw new TypeError("For each must return an array (or be one)");
  const incr = props.$incr !== undefined ? _forIncr() : null;
  if (incr !== null) {
    const rows = incr(
      props.$incr,
      items,
      by as (item: unknown, index: number) => unknown,
      children as (item: () => unknown, index: () => number) => ServerValue,
      true,
    );
    if (rows !== undefined) return rows;
  }
  const plain = Object.getPrototypeOf(items) === Array.prototype,
    dense = _forKeys(items, by as (item: unknown, index: number) => unknown, true) && plain;
  // Each row renders as row `index` of this list (ROW-KEYS; none for a list outside every unit): the list is render state
  // for the whole loop (a nested list puts back what it found), each row resets the row's state.
  const rl = ctx.rl,
    rk = ctx.rk,
    rs = ctx.rs;
  ctx.rl = listed === NOT_LISTED ? null : (listed as RowList);
  try {
    // A plain dense array: one list over the marked plan (`_list` keeps `.map`'s observable reads: Get map / length /
    // constructor, then each index).
    if (dense) {
      const fill = $list[1] as (tape: unknown[], base: number, item: unknown, index: number) => void,
        marked = rowPlan($list[0], props.$incr !== undefined),
        list = _list(
          items,
          noRow,
          marked,
          listed === NOT_LISTED
            ? fill
            : (tape, base, item, index) => {
                ctx.rk = index;
                ctx.rs = null;
                fill(tape, base, item, index);
              },
        );
      return ctx.dom !== null && items.length ? derivedDom.api!.list(ctx.dom, items, $list[0], marked, list) : list;
    }
    // Holes / subclasses: row by row, each between its row region markers (as the resume row hook writes them) — bare
    // when every row writes one element at the top (UIROWS: `roots`, as the row hook's rows; not an incremental list).
    const rows: ServerValue[] = new Array(items.length);
    let bare = props.$incr === undefined;
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      ctx.rk = index;
      ctx.rs = null;
      const value = (children as (get: () => unknown, at: () => number) => ServerValue)(
        () => item,
        () => index,
      );
      if (bare) bare = roots(value, 0) === 1;
      rows[index] = value;
    }
    if (!bare) for (let index = 0; index < rows.length; index++) rows[index] = compiledTemplate(ROW, [rows[index]!]) as unknown as ServerValue;
    return rows;
  } finally {
    ctx.rl = rl;
    ctx.rk = rk;
    ctx.rs = rs;
  }
}

// ---- Incremental lists (lane INCR2, `@rivetjs/runtime/server-incr`) ----
/** @internal The running derived render's frame when incremental lists cover it: its options carry an incr cache, and it is
 * not a discarded pass, an H-holes hit, a shell cache render or a DOM-data build. Else null. */
export function _incrFrame(): Recorder | null {
  const recorder = store.getStore();
  if (recorder === undefined || !(recorder.options as { incr?: unknown }).incr) return null;
  const ctx = recorder.derived;
  return ctx.off || ctx.base || ctx.sources !== null || ctx.dom !== null || useContext(DERIVED) !== ctx ? null : recorder;
}
/** @internal The running render's options carry an incr cache (`server-incr` data memo). */
export const _incrOn = (): boolean => !!(store.getStore()?.options as { incr?: unknown } | undefined)?.incr;
/** @internal What `count` replayed rows' `_rSig(key, init, undefined, LIT)` calls leave on the boundary they register on: the
 * deferral weight, and one `LIT` entry still at its init (a flush never ships it; nothing in a proven row writes it). */
export function _incrState(key: string, init: unknown, count: number): void {
  const ctx = useContext(DERIVED),
    owner = ctx && current(ctx);
  if (!ctx || !owner || owner.id < ctx.base || ctx.off || !count) return;
  register(owner, key, () => init, LIT, init);
  owner.weight += count;
}
/** @internal The render state a proven row may not change but by its keyed state (`server-incr` checks every row it renders
 * changed only that): written into `out`; [6] / [7] = the current boundary's keyed entries / weight. */
export function _incrStamp(recorder: Recorder, out: number[]): void {
  const ctx = recorder.derived,
    owner = current(ctx);
  out[0] = ctx.boundaries.length;
  out[1] = recorder.next;
  out[2] = ctx.dirty.size + ctx.counted.size + ctx.asyncs.length + ctx.listen.length + ctx.adopt.length;
  out[3] = ctx.wake.size;
  out[4] = owner === null ? -1 : owner.mark + (owner.hot ? 4 : 0) + (owner.on ? 8 : 0);
  out[5] = owner === null ? -1 : owner.made + owner.an;
  out[6] = owner === null ? 0 : owner.signals.length;
  out[7] = owner === null ? 0 : owner.weight;
}

/** Records of the boundaries not flushed yet (values read now), plus the wake lists changed since the last flush. */
// Island keys of the last flush's `i` (the tail's fetch-ahead lists their chunks).
let islandUrls: string[] = [];
// The last flush named the lite entries (`manifest.lite`): its tail loads the lite runtime.
let liteTail = false;
function flush(ctx: DerivedRender): FlushTail | null {
  islandUrls = [];
  liteTail = false;
  if (ctx.flushed === ctx.boundaries.length && ctx.dirty.size === 0 && ctx.changed.size === 0 && ctx.adopt.length === 0) return null;
  const b: BoundaryRecord[] = [],
    first = ctx.flushed === 0;
  let d: DerivedDom[] | undefined, e: Record<string, string> | undefined, rd: Record<string, string> | undefined;
  let star: Boundary | null = null,
    // Some name listens to every event (else no ancestor walk below).
    any = false;
  if (ctx.listened) for (const types of ctx.listened.values()) any ||= types === "*";
  // `_rData`'s check, unless this first flush writes nothing even with every conditional record kept (nothing it decides
  // can make the page ship then: a demotion only keeps a conditional parent).
  if (ctx.pending !== null && (ctx.flushed !== 0 || !(weakOnly(ctx, true) || inertOnly(ctx, true)))) settle(ctx);
  deferFlags(ctx, ctx.flushed);
  keep(ctx, ctx.flushed);
  // ZERO Z3: the first flush keeps only weak boundaries (the router's Root / App with nothing live below them) and nothing
  // else for the browser (no island, Async, wake list): the page ships nothing. Later flushes (streamed segments) only
  // follow an `Async`, which keeps the shell's records (`an`).
  // RT-DIET2 DOCS-CHROME: likewise when nothing on the page can become live — no record listens or has a trigger, no
  // island / `Async` / DOM data — below a weak root (the client router off): its records only render, and its links
  // (the root's document click listener) load documents, as on a page without them (an MPA: docs sites, every link
  // `data-rivet-reload`, shipped the tail, the loader and the router on a link intent for nothing).
  if (ctx.flushed === 0 && (weakOnly(ctx) || inertOnly(ctx))) {
    ctx.flushed = ctx.boundaries.length;
    ctx.listen = [];
    return null;
  }
  // D5: a dropped `COND` record's unit runs in the browser inside its nearest kept ancestor's adopt run, so the types its
  // unit listens to (spread listener props: a cdk Link's press handlers inside ui Breadcrumbs) are that ancestor's — else
  // a cold `pointerdown` there adopted nothing and the press's `click` found no press started (REDS-UI 2026-10-28). After
  // the inert check: listeners of static instances alone still ship nothing.
  for (let i = ctx.boundaries.length - 1; i >= ctx.flushed; i--) {
    const x = ctx.boundaries[i]!,
      ev = x.ev;
    if (!(x.flags & COND) || x.kept || !ev) continue;
    let a = x.parent;
    while (a && a.flags & COND && !a.kept) a = a.parent;
    if (a && a.ev !== "*" && a.ev !== ev) a.ev = ev === "*" || !a.ev ? ev : typesOf(ev).reduce(listenOf, a.ev);
  }
  for (let i = ctx.flushed; i < ctx.boundaries.length; i++) {
    const boundary = ctx.boundaries[i]!;
    if (boundary.flags & COND && !boundary.kept) continue;
    boundary.flags &= ~COND;
    const signals: unknown[] = [];
    for (const entry of boundary.signals) {
      const v = entry[1]();
      // `LIT` / `DOMREAD` key still holding its init: the browser's own init / markup (DEV: unless a `LIT` object was mutated in
      // place during render).
      if (entry.length > 2 && v === entry[2] && (!DEV || entry.length < 4 || litSame(entry[0], v, entry[3]!))) continue;
      if (isData(v)) signals.push(entry[0], v);
      else boundary.flags |= UNKEYED;
    }
    if (!boundary.out) boundary.flags |= SILENT;
    // The nearest kept ancestor (a dropped `COND` parent of an independent child is not on the wire).
    let parent = boundary.parent;
    while (parent && parent.flags & COND && !parent.kept) parent = parent.parent;
    // The record taking this flush's document click listeners (`g` below): it listens to every event.
    if (!parent && !star && ctx.listen.length) any = !!(star = boundary);
    // ZERO REGRESS: below a record that listens to every event (`*`: the router's `App`), any event adopts every record
    // around its target outermost first (`dom-derived.ts` `around`), so a standalone adopt never happens — an independent
    // record there would ship its props for nothing (a route page's `data`, again next to the route data). Without a
    // trigger (`load` / `idle` / `visible` adopt it on their own) it adopts with its parent, as a dependent one.
    // (RT-DIET2: not a `CTXFREE` one — its unit reads nothing an ancestor provides, so `around` adopts it standalone.)
    if (any && boundary.flags & INDEPENDENT && boundary.props && !(boundary.flags & (TRIGGERS | CTXFREE)))
      for (let a = parent; a; a = a.parent)
        if (!(a.flags & COND && !a.kept) && (a === star || ctx.listened?.get(a.name) === "*")) {
          boundary.flags &= ~(INDEPENDENT | CTXFREE);
          boundary.props = null;
          break;
        }
    // (`CTXFREE` only matters below another record: an outermost one adopts with no unit above it anyway.)
    if (!parent) boundary.flags &= ~CTXFREE;
    const record: BoundaryRecord = [boundary.id, parent?.id ?? 0, boundary.flags, boundary.name, signals];
    let props = boundary.props;
    if (props && boundary.read) {
      const kept = shipped(props, boundary.read);
      // The names table says which keys a record without them reads back (once per name and flush).
      if (kept !== props) (rd ??= {})[boundary.name] = boundary.read;
      props = kept;
    }
    if (props) record.push(ctx.dom?.length ? (derivedDom.api!.props(ctx.dom, boundary.id, props, [], (d ??= []), 0) as object) : props);
    b.push(record);
    // D5 by NAME (R-30): the union over the name's instances; a patch re-sends a name whose union grew.
    // (Siblings share their site's `ev` string: the union is the same string, nothing allocated.)
    const ev = boundary.ev;
    if (ev) {
      const seen = (ctx.listened ??= new Map()).get(boundary.name);
      if (seen !== ev && seen !== "*") {
        let all = seen ?? "";
        if (ev === "*") all = "*";
        else
          for (let i = 0, j = 0; i <= ev.length; i++)
            if (i === ev.length || ev.charCodeAt(i) === 32) ((all = i > j ? listenOf(all, ev.slice(j, i)) : all), (j = i + 1));
        if (all !== seen) (((e ??= {})[boundary.name] = all), ctx.listened.set(boundary.name, all), (any ||= all === "*"));
      }
    }
  }
  ctx.flushed = ctx.boundaries.length;
  const tail: FlushTail = { b };
  if (rd) tail.r = rd;
  if (ctx.adopt.length) {
    const lean = new Set(ctx.lean);
    tail.i = ctx.adopt.splice(0).map((island) => (island.on === "visible" && lean.has(island) ? 0 : islandUrls.push(island.key), island.id));
  }
  if (d?.length) tail.d = d;
  // `_rListen`: the first top-level boundary of this flush takes the pending document click listeners.
  if (ctx.listen.length) {
    const root = b.find((record) => record[1] === 0);
    if (root) {
      tail.g = ctx.listen.map((match) => [root[0], match]);
      ctx.clicks ||= ctx.listen.join(",");
      // RT-DIET2: the document click listener's boundary (the router's `Root`) no longer listens to every event (was the
      // ZERO intake 3 rule): a unit below it that reads what it provides (the client router: `invalidate`, navigation from
      // a portal) is not `CTXFREE`, and `dom-derived.ts` `around` adopts every record around such a unit's event outermost
      // first anyway; a `CTXFREE` unit (the build proved it reads nothing the route hosts provide) adopts standalone, and an
      // event outside every listening record acts natively (no runtime, no router chunk before a link intent).
      ctx.listen = [];
    }
  }
  const manifest = ctx.options?.manifest;
  if (manifest) {
    const m: Record<string, string> = {},
      k: Record<string, string> = {};
    let named = false,
      keyed = false;
    for (const [id, , , name] of b) {
      const url = manifest.symbols?.[name];
      if (url !== undefined) ((m[name] = url), (named = true));
      if (ctx.keys[id] !== undefined) ((k[id] = ctx.keys[id]!), (keyed = true));
    }
    if (named) tail.m = m;
    if (keyed) tail.k = k;
  }
  // D5: per boundary name the types its units listen to (`*` = any). Always on a shell tail (no `e` = a tail without the
  // facts: every record listens to everything); a patch carries the names whose union grew. Only with a compiler that
  // emits every listened type in `_rB` `events` (FE-COMPILE D5 facts, same wasm batch): an old `events` (non-default
  // types only) would make `e` drop click / input listeners.
  if (e || first) tail.e = e ?? {};
  if (ctx.dirty.size) {
    const w: Record<string, number[]> = {};
    for (const id of ctx.dirty) w[id] = [...ctx.wake.get(id)!];
    ctx.dirty.clear();
    tail.w = w;
  }
  if (ctx.counted.size) {
    const c: Record<string, number> = {};
    for (const x of ctx.counted) c[x.id] = x.made;
    ctx.counted.clear();
    tail.c = c;
  }
  if (ctx.changed.size) {
    // A segment settled but not written yet ships as pending: its value comes with its own content (`segments` marks it
    // changed again when it writes it). Its pending entry ships once: a repeat changes nothing in the browser (every
    // patch repeating every settled, unwritten one was O(n²) work and bytes over a page's segments).
    const a: DerivedAsync[] = [];
    for (const x of ctx.changed) {
      if ((x.state === 1 || x.state === 2) && (x.out || !ctx.stream)) a.push(x.state === 1 ? [x.id, x.b, x.k, x.enc ? 2 : 1, x.value] : [x.id, x.b, x.k, 0]);
      else if (!x.told) ((x.told = true), a.push([x.id, x.b, x.k]));
    }
    ctx.changed.clear();
    if (a.length) tail.a = a;
  }
  // Every boundary of this flush was a static conditional instance: nothing for the browser (no runtime, no chunk).
  if (!b.length && !tail.i && !tail.d && !tail.w && !tail.c && !tail.a) return null;
  // ZERO LITE-WIRE: a shell whose records all have lite residuals (and nothing else the lite runtime does not handle)
  // names the lite entries; `derivedTail` writes the lite runtime. Decided once, on the shell: no `Async` → no patch.
  const lite = first && manifest?.lite;
  if (lite && b.length && !tail.i && !tail.d && !tail.w && !tail.c && !tail.a && !ctx.lean.length) {
    const m: Record<string, string> = {};
    let all = !tail.g;
    for (const record of all ? b : []) {
      // RT-DIET: any record with a residual (the compiler emits one only for a compile-time independent boundary). A
      // render-time demotion (`DEMOTED`: props that are not data, or no context proof) concerns re-running the component
      // body with its props / context; a residual reads no context, and props only when `lite.props` names it
      // (JS-DIET-2: then its record must hold them) — otherwise it adopts the server nodes alike.
      // (`UNKEYED`: a keyed value that is not data stayed off the record; a residual would take the site's init instead.)
      const url = record[2] & UNKEYED || (record[2] & DEMOTED && lite.props?.includes(record[3])) ? undefined : lite.symbols[record[3]];
      if (url === undefined) {
        all = false;
        break;
      }
      m[record[3]] = url;
    }
    if (all) ((tail.m = m), (liteTail = true));
    // RT-DIET2 mixed lite: every record that can become live (a listening name, no trigger) has a residual and adopts
    // standalone (independent, context-free or outermost); the others (the router's `Root` / `App`, a renders-only page)
    // only adopt through the full runtime — on a link intent (`g`) or when the lite runtime falls back. The tail stays the
    // ordinary one (`m` = ordinary chunks, for the full runtime) plus `l` (lite entries of the live records); `derivedTail`
    // writes the lite runtime, fetches ahead only it and those entries, and names the full runtime + its fetch-ahead list.
    else if (manifest!.runtime) {
      const l: Record<string, string> = {},
        listened = ctx.listened;
      let ok = true;
      for (const record of b) {
        const types = listened?.get(record[3]);
        if (!types && !(record[2] & TRIGGERS)) continue;
        const url = record[2] & (UNKEYED | TRIGGERS) ? undefined : lite.symbols[record[3]];
        if (url === undefined || !(record[2] & INDEPENDENT) || !(record[2] & CTXFREE || record[1] === 0)) {
          ok = false;
          break;
        }
        l[record[3]] = url;
      }
      if (ok) ((tail.l = l), (liteTail = true));
    }
  }
  return tail;
}

/** DEV: a `LIT` object init mutated in place during render (identity kept, JSON changed) ships its value, with a warning
 * (render must not mutate a literal init: the browser starts from a pristine one). */
function litSame(key: string, value: unknown, json: string): boolean {
  if (JSON.stringify(value) === json) return true;
  console.warn("Rivet resume: keyed signal " + key + " was mutated in place during render (its literal init changed); write a new value instead");
  return false;
}

/** Every record the first flush would write is weak, and the render made nothing else the browser needs. */
function weakOnly(ctx: DerivedRender, all?: boolean): boolean {
  if (ctx.adopt.length || ctx.dirty.size || ctx.counted.size || ctx.changed.size || ctx.dom?.length) return false;
  let weak = false;
  for (const x of ctx.boundaries) {
    if (x.an) return false;
    if (x.flags & COND && !x.kept && !all) continue;
    if (!x.weak) return false;
    weak = true;
  }
  return weak;
}

/** RT-DIET2: no record the first flush would write can become live, and one of them is weak (the router's root, client router off). */
function inertOnly(ctx: DerivedRender, all?: boolean): boolean {
  if (ctx.boot || ctx.adopt.length || ctx.asyncs.length || ctx.an || ctx.dom?.length) return false;
  let weak = false;
  for (const x of ctx.boundaries) {
    if (x.flags & COND && !x.kept && !all) continue;
    // (A weak record's listeners are the router's, which alone do not make a page resumable.)
    if (x.weak) weak = true;
    else if (x.an || x.ev || x.flags & TRIGGERS) return false;
  }
  return weak;
}

// ---- Conditional boundaries (M6-PARITY 6b, 2026-10-22) ----
// Props are live when the caller passes a reactive value; literals are static. The build marks `COND` the boundaries
// without a change source of their own (no handler, keyed state, effect, resource, Async, island): they are boundaries
// only because some caller may feed them live data, a live context, or because they render an interactive child. Per
// instance, the server keeps such a record when the instance turned out live: its unit read a source that can change
// from outside its subtree (`changes`: a live prop getter, slot content reading the caller's signal, a context value over
// a signal), a dependent boundary below it was kept (an independent one adopts standalone: ZERO C3), its body installs a listener (`_rHandler` / `_rHandlers` saw a function,
// STATIC-ZERO T3), it holds an `Async` / island trigger / keyed state, something it made escaped
// or it wrote outside (`EAGER_MARK`), or the render holds a store (store reads are not tracked). Otherwise the record is
// dropped: its markers stay on the page (inert: no record, the browser's adopt run of an ancestor keeps its server nodes
// as a hole), and a page of static instances only (`<Meter value={40}>`) ships no tail, no runtime, no chunk.
function keep(ctx: DerivedRender, from: number): void {
  const all = ctx.stores || moduleStores;
  for (let i = ctx.boundaries.length - 1; i >= from; i--) {
    const x = ctx.boundaries[i]!;
    if (
      !(x.flags & COND) ||
      all ||
      x.hot ||
      x.kept ||
      x.on ||
      x.flags & TRIGGERS ||
      x.an ||
      x.signals.length ||
      x.mark & EAGER_MARK ||
      ctx.keys[x.id] !== undefined
    ) {
      x.kept = true;
      // An independent child adopts standalone: it keeps no ancestor (ZERO C3: a renders-only page root over independent
      // cards ships no record, so the browser adopts no ancestor unit around a card's event).
      if (x.parent && !(x.flags & INDEPENDENT)) x.parent.kept = true;
    }
  }
}

/** The shell's tail script (null when the render opened no boundary). A trusted one-fragment template, as the state script. */
export function derivedTail(ctx: DerivedRender): ServerValue {
  const tail = flush(ctx);
  ctx.tailed = true;
  const options = ctx.options;
  // Lean islands (M6-PARITY): their records + the bridge's boot, before the boundaries tail (each script reads the one
  // right before it). A page whose only boundaries are such islands ships nothing else.
  const lean = ctx.lean.length ? ctx.lean[0]!.tail(ctx.lean, options?.manifest as never, options?.nonce ? cleanNonce(options.nonce) : "") : "";
  if (!tail) return (options?.preload?.runtime?.(""), lean ? template([lean]) : null);
  if (!options?.manifest?.runtime) return template([lean + '<script type="rivet/boundaries">' + encodeTail(tail) + "</script>"]);
  // Fetch-ahead (DERIVED-C): the runtime, the chunks of the page's boundaries (tail `m`) and their static import closures
  // (manifest `deps`) as modulepreloads (`data-fo`; fetched + compiled; in the background the loader's prime then evaluates them, LITE-BOOT): in the background
  // after `load` per `data-fw` (ZERO ONDEMAND: idle by default, `load`, or `intent` = none), and at once on the first
  // intent, so the first click evaluates modules already in the module map instead of an import waterfall.
  // The script's attributes and the loader are a pure function of (manifest, fetch-ahead list, extra event types, boot,
  // document clicks, nonce presence): frozen fragments memoised per manifest, so the attributes and the loader are encoded
  // once per process, not per request; the JSON and the nonce are slots.
  const manifest = options.manifest,
    // FLAT: the list-free runtime (manifest `flat`, no lazy rows) when nothing on the page can hand it server rows: no keyed
    // list inside a boundary, no streamed `Async` (a later patch may bring one), not a shell cache render (stored shells
    // serve other renders' holes). It adopts any page correctly; a list it meets anyway adopts eagerly (slower, same result).
    full = manifest.flat && !ctx.listed && !(ctx.stream && ctx.asyncs.length) && ctx.base === 0 && ctx.sources === null ? manifest.flat : manifest.runtime!,
    runtime = liteTail ? manifest.lite!.runtime : full,
    nonce = options.nonce ? cleanNonce(options.nonce) : "",
    // RT-DIET2 mixed lite: ahead = the lite runtime + the live records' lite entries; the full runtime's list rides in the
    // tail (`F`, fetched on a link intent / fallback only).
    // ROUTER-PRIME: the modules the root's `ready` loads (manifest `ready`), when its record ships (not on lite pages).
    prime = tail.l ? null : readyOf(ctx, manifest, tail),
    ahead = tail.l ? liteAhead(manifest, tail.l, runtime) : fetchAhead(manifest, tail, runtime, prime),
    // RT-DIET2: a page whose only live records are document click listeners (the router's links, nothing else listening,
    // no trigger) fetches nothing in the background: its full runtime + router chunks load on the first link intent.
    when = options.preload?.lean || (!options.preload?.ahead && linksOnly(tail)) ? "intent" : (options.preload?.ahead ?? "idle");
  options.preload?.runtime?.(runtime);
  if (tail.l) tail.F = fetchAhead(manifest, tail, full) || full;
  // The prime may run that record's `ready`: what it loads is on the list (fetched ahead, so no request of its own).
  else if (prime && ahead) tail.p = prime[0];
  // IDLE-PREFETCH: the lazy parts the fetch-ahead list reaches (`data-fl`), fetched after it (not on lite pages).
  const later = ahead && manifest.lazy && !tail.l ? fetchLater(manifest, ahead) : "";
  // (Encoded after the fetch-ahead list: encoding rewrites the records' names in place.)
  const pieces = tailPieces(tail);
  let events = "";
  dragTypes(ctx.events);
  for (const type of ctx.events) if (!DEFAULT_TYPES.has(type)) events += events ? " " + type : type;
  const boot = ctx.boot ? visibleBoot(ctx) : null,
    cut = loaderCuts(ctx, tail, events, boot, !!ahead && when === "intent");
  // (`later` is a function of the manifest and `ahead`.)
  const key =
    cut +
    (nonce ? "n" : "-") +
    (boot === null ? "-" : "b" + boot) +
    (liteTail ? "l" : runtime === manifest.flat ? "f" : "-") +
    when +
    events +
    "\0" +
    ctx.clicks +
    "\0" +
    ahead;
  let memo = tails.get(manifest);
  if (memo === undefined) tails.set(manifest, (memo = new Map()));
  let fragments = memo.get(key);
  if (fragments === undefined) {
    fragments = tailFragments(runtime, ahead, when, events, ctx, boot, !!nonce, later, cut);
    // Bounded: an app with more page shapes than this re-builds the rest per request.
    if (memo.size < 512) memo.set(key, fragments);
  }
  const json = jsonRecord(pieces),
    record = compiledTemplate(fragments, nonce ? [json, nonce] : [json]);
  return lean ? [template([lean]), record] : record;
}
// The tail JSON's pieces (`tailPieces`) as one trusted record: each piece a fragment, written as it is.
const jsonRecord = (pieces: string[]): ServerValue =>
  (pieces.length === 1 ? template(pieces) : template(pieces, new Array<string>(pieces.length - 1).fill(""))) as unknown as ServerValue;
/** The fetch-ahead list (`data-fo`, ZERO R6a `foUrls`): the runtime and the chunks of the boundaries that can become live (D5
 * listening records, triggers, document click listeners and what adopting them needs; every boundary without D5 facts), the
 * chunks of the islands an adopt run hydrates (M6-PARITY), the DOM data reader of a tail with `d` entries, and their static
 * import closures (manifest `deps`). Nothing live and
 * no island: empty (no fetch-ahead, the runtime never boots). */
function fetchAhead(manifest: Partial<ResumeManifest>, tail: FlushTail, runtime: string, prime?: readonly [number, readonly string[]] | null): string {
  const islands = (manifest as { islands?: Record<string, string> }).islands,
    list = islandUrls.map((key) => islands?.[key]!).filter(Boolean),
    names = foNames(tail);
  if (!names.size && !list.length) return "";
  // ROUTER-PRIME: the root's `ready` modules, when the root itself is fetched ahead (the prime warms it).
  if (prime && names.has(manifest.ready!.root)) list.push(...prime[1]);
  else if (prime) prime = null;
  // DOM data: the browser's reader chunk, which the runtime imports for this tail's `d` entries.
  if (DOM_DATA_SERVER && tail.d) list.push(manifest.domData!);
  // A pure function of (manifest, names, islands): memoised per manifest (ZERO REGRESS: the closure over chunk deps cost a
  // routed page ~0.5 µs per request).
  // (Another runtime than `runtime`: the lite one, or `flat`.)
  let key = runtime === manifest.runtime ? list.join(" ") : (runtime === manifest.flat ? "\u0003" : "\u0001") + list.join(" ");
  for (const name of names) key += "\0" + name;
  let memo = aheads.get(manifest);
  if (memo === undefined) aheads.set(manifest, (memo = new Map()));
  let ahead = memo.get(key);
  if (ahead === undefined) {
    ahead = urlsOf(names, tail.m, runtime, manifest.deps, list).join(" ");
    // Bounded like `tails`: past it, the rest is computed per request.
    if (memo.size < 512) memo.set(key, ahead);
  }
  return ahead;
}
const aheads = new WeakMap<object, Map<string, string>>();
/** ROUTER-PRIME: [the root record's id, the modules its `ready` loads] for this page's route (manifest `ready`), else null.
 * A payload whose table needs the built-in decoders (`EncodedData.x`: `ready` loads that chunk too) adds it. */
function readyOf(ctx: DerivedRender, manifest: Partial<ResumeManifest>, tail: FlushTail): readonly [number, readonly string[]] | null {
  const route = ctx.options?.preload?.route,
    ready = manifest.ready,
    urls = route === undefined ? undefined : ready?.routes[route];
  if (!urls) return null;
  const root = tail.b.find((r) => r[3] === ready!.root);
  if (!root) return null;
  const v = ctx.verified?.[0] as Partial<EncodedData> | undefined;
  return [root[0], v && typeof v === "object" && "t" in v && typeof v.x === "string" ? [...urls, v.x] : urls];
}
/** The later fetch list (`data-fl`, IDLE-PREFETCH `laterUrls`) of a fetch-ahead list, memoised per manifest like `aheads`. */
function fetchLater(manifest: Partial<ResumeManifest>, ahead: string): string {
  let memo = laters.get(manifest);
  if (memo === undefined) laters.set(manifest, (memo = new Map()));
  let later = memo.get(ahead);
  if (later === undefined) {
    later = laterUrls(ahead.split(" "), manifest.lazy!, manifest.deps).join(" ");
    if (memo.size < 512) memo.set(ahead, later);
  }
  return later;
}
const laters = new WeakMap<object, Map<string, string>>();
/** RT-DIET2: the tail's only live records are its document click listeners (`g`): no listening name, no trigger. */
function linksOnly(tail: FlushTail): boolean {
  if (!tail.g || tail.l || tail.i || tail.a) return false;
  for (const name in tail.e) if (tail.e[name]) return false;
  for (const r of tail.b) if (r[2] & TRIGGERS) return false;
  return true;
}
/** RT-DIET2 mixed lite: the lite runtime + the live records' lite entries + their static closures, memoised like `aheads`. */
function liteAhead(manifest: Partial<ResumeManifest>, l: Record<string, string>, runtime: string): string {
  let key = "\u0002";
  for (const name in l) key += "\0" + name;
  let memo = aheads.get(manifest);
  if (memo === undefined) aheads.set(manifest, (memo = new Map()));
  let ahead = memo.get(key);
  if (ahead === undefined) {
    ahead = urlsOf(new Set(Object.keys(l)), l, runtime, manifest.deps, []).join(" ");
    if (memo.size < 512) memo.set(key, ahead);
  }
  return ahead;
}
/** Per manifest: memo key (`derivedTail`) → the tail script's frozen fragments around the JSON (and nonce) slots. */
const tails = new WeakMap<object, Map<string, readonly string[]>>();
/** ZERO ABI-SPLIT: the ids of the page's `VISIBLE` boundaries when they are its only triggers (no load / idle trigger, no
 * hydrated island): the loader starts the runtime when one of them is on screen (`data-boot="<ids>"`); else "" (start now). */
function visibleBoot(ctx: DerivedRender): string {
  if (ctx.adopt.length) return "";
  let ids = "";
  for (const b of ctx.boundaries)
    if (b.flags & TRIGGERS) {
      if (b.flags & (LOAD | IDLE)) return "";
      ids += ids ? " " + b.id : String(b.id);
    }
  return ids;
}
function tailFragments(
  runtime: string,
  ahead: string,
  when: string,
  events: string,
  ctx: DerivedRender,
  boot: string | null,
  nonce: boolean,
  later: string,
  cut: number,
): readonly string[] {
  // The derived client: attributes the loader reads, then the loader (same nonce sanitising as the serialized loader).
  const attrs =
    ' data-rt="' +
    attr(runtime) +
    '"' +
    (events ? ' data-events="' + attr(DEFAULT_EVENTS + " " + events) + '"' : "") +
    (boot === null ? "" : boot ? ' data-boot="' + boot + '"' : " data-boot") +
    (ctx.clicks ? ' data-g="' + attr(ctx.clicks) + '"' : "") +
    (ahead ? ' data-fo="' + attr(ahead) + '"' + (when === "idle" ? "" : ' data-fw="' + when + '"') : "") +
    (later ? ' data-fl="' + attr(later) + '"' : "");
  const open = '<script type="rivet/boundaries"' + attrs + ">",
    // Lazy parts (IDLE-PREFETCH): the loader whose fetch-ahead also fetches `data-fl` once the list loaded (`derivedFetchLater`);
    // drag types (COLD-DND): with the cold drag add-on (`derivedDrag`).
    loader = loaderOf((boot ? 1 : 0) | (later ? 2 : 0) | (DRAG.test(events) ? 4 : 0), cut);
  return Object.freeze(nonce ? [open, '</script><script nonce="', '">' + loader + "</script>"] : [open, "</script><script>" + loader + "</script>"]);
}
/** The loader's event types when `data-events` is absent (`resume-loader-derived.ts`); `data-events` = these + the page's
 * other listener types (boundary `events`, spread listener props). */
const DEFAULT_EVENTS = "click input change submit keydown pointerdown pointerup pointercancel mousedown mouseup focusin focusout";
const DEFAULT_TYPES = new Set(DEFAULT_EVENTS.split(" "));
// COLD-DND: a page listening to a drag type ships the loader with the cold drag add-on (`derivedDrag`); others keep theirs.
const DRAG = /(?:^| )d(?:rag|rop)/;
// The loader by [visible boot, lazy parts, drag] bits.
const DERIVED_LOADERS = [
  DERIVED_LOADER,
  DERIVED_LOADER_VISIBLE,
  DERIVED_LOADER_LATER,
  DERIVED_LOADER_VISIBLE_LATER,
  DERIVED_LOADER_DRAG,
  DERIVED_LOADER_VISIBLE_DRAG,
  DERIVED_LOADER_LATER_DRAG,
  DERIVED_LOADER_VISIBLE_LATER_DRAG,
];
// HTMLBYTES: per [variant, cut bits] the loader with those parts deleted, made on first use.
const LOADERS: string[] = [];
const loaderOf = (variant: number, cut: number): string =>
  (LOADERS[variant * 64 + cut] ??= DERIVED_LOADER_CUTS.reduce(
    (loader, pairs, bit) => (cut & (1 << bit) ? pairs.reduce((l, [from, to]) => l.replace(from, () => to), loader) : loader),
    DERIVED_LOADERS[variant]!,
  ));
/**
 * HTMLBYTES: the loader parts this page provably never runs (`DERIVED_LOADER_CUTS` bits, `build-loader.ts`): 1 the cold-key
 * hold and 2 the cold pointer capture when no record listens to `keydown` / `pointerdown` (nor to `*`) and the tail has no
 * `k` — their `data-rk` / `data-rv-capture` belong to widgets whose handlers make their record listen —, only when the
 * listened types cover every record the loader can meet (no `Async`: a streamed record listens to everything; no shell
 * cache render, no island); 4 the `invalid` / `contextmenu` hold without either in `data-events`; 8 the document click
 * listeners' match without `data-g`; 16 the hover hold + pruning of `intent` pages on any other `data-fw`; 32 the
 * `data-boot` checks without `data-boot`.
 */
function loaderCuts(ctx: DerivedRender, tail: FlushTail, events: string, boot: string | null, intent: boolean): number {
  let cut = (/(?:^| )(?:invalid|contextmenu)(?: |$)/.test(events) ? 0 : 4) | (ctx.clicks ? 0 : 8) | (intent ? 0 : 16) | (boot === null ? 32 : 0);
  if (ctx.listened && !ctx.asyncs.length && ctx.base === 0 && ctx.sources === null && !ctx.lean.length && !tail.i) {
    let typed = false,
      keys = !tail.k,
      press = true;
    for (const types of ctx.listened.values())
      if (types) {
        typed = true;
        if (types === "*") keys = press = false;
        else {
          const list = " " + types + " ";
          if (list.includes(" keydown ")) keys = false;
          if (list.includes(" pointerdown ")) press = false;
        }
      }
    if (typed) cut |= (keys ? 1 : 0) | (press ? 2 : 0);
  }
  return cut;
}
const attr = (value: string): string => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** A streamed segment's patch (records + wake lists added since the last flush), "" when nothing was added. */
export function derivedPatch(ctx: DerivedRender, marker: number): string {
  const tail = flush(ctx);
  return tail ? '<script type="rivet/boundaries" data-patch="' + marker + '">' + encodeTail(tail) + "</script>" : "";
}

// ---- Shell cache (DERIVED-C3, 2026-10-21) ----
// A stored shell of a derived page (router route rule `shell`, `server-shell.ts`): the prefix ends after the derived tail
// (boundaries script + loader). Muted replay: the shell renders again, its tail is flushed (records count as written) but
// not written. H-holes: the fill retains its top-level `Async` holes (`$hole`) with their unit key / place and the next
// boundary id; a hit renders no shell, re-runs each hole under its frame with this render's recorder (`hole`: the fill's
// key / place forced, content boundaries numbered from the fill's `next`), and its patches carry what the fill's did — not
// wake lists from the content's reads of shell boundaries: a fill whose content made one keeps the entry on replays.
const DERIVED_SEAL: ShellSeal = Object.freeze({ d: 1 });
/**
 * The shell tail of a derived render (DERIVED-C3; `server-shell.ts` `shellHook` calls it as `DerivedShell.tail`, so servers
 * of serialized builds carry none of it): the tail is the boundaries script + the loader, values only (no
 * numbering to seal or thaw). Fill: the default tail writes (the prefix ends after it); with `holes`, the top-level holes
 * retained with the derived recorder's keys and numbering. Replay: the tail is flushed, not written; an H-holes hit checks
 * its holes against the fill's.
 */
function shellTail(
  derived: DerivedRender,
  options: ShellHookOptions,
  recorder: Recorder,
  kept: ShellHole[] | null,
  refused: string | null,
  reset: () => void,
  frameSignals: FrameSignals,
): boolean {
  // Not covered: no stream.
  const covered = derived.stream;
  const replay = options.replay;
  if (!replay) {
    if (options.holes) {
      const seal = covered ? SHELL.seal(derived) : null;
      const why = !covered
        ? "no streamed resumable state of the derived model"
        : typeof seal === "string"
          ? seal
          : (refused ??
            ((kept ??= []).length === 0
              ? "no streamed boundary"
              : kept.length !== derived.asyncs.length
                ? "a streamed boundary is not a top-level `Async` the compiler marked `$hole`"
                : null));
      const scope = why === null ? runWithOwner(kept![0]!.pin, _idScope) : null;
      if (why !== null || !scope) options.holes(null, why ?? "no id scope");
      else {
        const sealed = seal as DerivedSeal;
        options.holes(
          {
            holes: kept!,
            n: recorder.next,
            ids: scope.n,
            prefix: scope.prefix,
            watch: frameSignals(kept!, (fn) => SHELL.source(derived, fn)),
            derived: sealed,
            check: () => SHELL.crossed(derived, sealed),
          },
          null,
        );
      }
      reset();
    }
    if (covered) options.seal?.(DERIVED_SEAL);
    options.cut?.();
    return false;
  }
  if (!covered) {
    options.mismatch?.("the replay's page has no streamed resumable state of the derived model");
    options.cut?.();
    return false;
  }
  const retained = options.retained;
  if (retained) {
    const holes = retained.derived?.holes ?? [];
    if (derived.asyncs.length !== holes.length) options.mismatch?.("the hit opened " + derived.asyncs.length + " boundaries, the stored shell " + holes.length);
    else if (derived.asyncs.some((a, i) => a.id !== i + 1 || a.b !== holes[i]![0] || a.k !== holes[i]![1]))
      options.mismatch?.("the hit's boundaries number differently from the stored shell's");
  }
  SHELL.mute(derived);
  options.cut?.();
  return true;
}

const SHELL: DerivedShell = {
  tail: shellTail,
  mute: (ctx) => void flush(ctx),
  seal(ctx) {
    if (ctx.asyncs.some((a) => a.state !== 0 || a.parent !== null)) return "a hole's content rendered before the shell ended";
    return { next: ctx.next, holes: ctx.asyncs.map((a) => [a.b, a.k] as const) };
  },
  begin(ctx, seal) {
    ctx.next = ctx.base = seal.next;
  },
  hole(ctx, seal, i, fn) {
    ctx.forced = seal.holes[i] ?? null;
    try {
      return withDerived(ctx, fn);
    } finally {
      ctx.forced = null;
    }
  },
  crossed(ctx, seal) {
    for (const [id, readers] of ctx.wake)
      if (+id.slice(0, id.indexOf(".")) < seal.next)
        for (const reader of readers) if (reader >= seal.next) return "a hole's content reads keyed state of a shell boundary (wake list)";
    return null;
  },
  source: (ctx, fn) => ctx.sources?.get(fn),
};
