// Code generation for file routes. Output is ordinary TSX/TS written to `.rivet/` so the Rivet
// compiler (incl. resume mode) treats it like hand-written application code.
import { posix } from "node:path";
import type { RouteEntry, RouteModule, RouteTable } from "./routes.ts";
import type { TransitionOptions } from "../client/transitions.ts";
import { normalizeBase } from "../shared/base.ts";
import type { TrailingSlash } from "../shared/slash.ts";
import type { DocumentPrefetch, PrefetchEagerness } from "../shared/prefetch.ts";

export interface CodegenOptions {
  /** Routes directory relative to the project root, posix (e.g. `src/routes`). */
  routesDir: string;
  /** Output directory relative to the project root, posix (default `.rivet`). */
  outDir?: string;
  /** Root-relative module whose default export is the `DocumentShell`; re-exported by the server entry. */
  document?: string;
  /**
   * `server` (default): client navigation uses the data endpoint. `static`: prerendered `_data.json`
   * files. `csr`: no server; pages mount in the browser without loader data (`.server.ts` is an error).
   */
  mode?: "server" | "static" | "csr";
  /**
   * `components`: component head (`@rivetjs/kit`): layouts and pages render under their `HeadLevel`,
   * client navigation applies route heads, and the server entry hands the request's head sink to the
   * app (the handler holds the document start until the shell rendered).
   */
  head?: "components";
  /** Route transitions + pending UI (`@rivetjs/router/transitions`, loaded on first navigation intent). */
  transitions?: boolean | TransitionOptions;
  /** Route announcer (a live region given each new page's title after client navigation). Default true. */
  announce?: boolean;
  /** URL base path (`/app`, Vite's `base`): route patterns of the generated files carry it (types do not). */
  base?: string;
  /**
   * The app reads search params (`useSearchParams()` / `SearchParams`): the server entry provides the
   * request's and the resume entry the browser's. Off: none of it ships (the Vite plugin detects it).
   */
  searchParams?: boolean;
  /**
   * The app calls `navigate()` / `invalidate()` / `revalidate()` / `setSearchParams()` (or uses
   * `@rivetjs/forms`): the App serves them (`rivet:go` listener, `data-rivet-go` on the routes element).
   * Off: no listener, no resume state; calls load the document.
   */
  navigate?: boolean;
  /**
   * The app uses `@rivetjs/forms` (implies `navigate`): every router handler first installs the router brand
   * (`_brand(_go)`, `Symbol.for("rivet.router")`) forms reach the router through. Off: no brand, no `_go`.
   */
  forms?: boolean;
  /** The app reads `useParams()`: pages and persisted layouts render under the params context. */
  params?: boolean;
  /** The app renders `<Link active>`: the App re-marks active links after each client navigation (`_markActive`). */
  activeLinks?: boolean;
  /**
   * Document prefetch (`@rivetjs/router/prefetch`): the server entry wraps the document shell so every
   * page's head carries the Speculation Rules + inline fallback; a string is also the default for unmarked links.
   */
  prefetch?: boolean | DocumentPrefetch;
  /** Speculation Rules eagerness when `prefetch` is on (absent: `moderate`). */
  prefetchEagerness?: PrefetchEagerness;
  /** `false`: no route-path RegExp in the prefetch rules (only reload / external links take part). */
  prefetchPaths?: boolean;
  /**
   * Router intent prefetch (link hover / focus loads the target's data + page chunk ahead of the click). Absent (the
   * default): none — intent only boots the router; no prefetch code ships. `"marked"`: links marked
   * `data-rivet-prefetch="intent"` (`<Link prefetch="intent">`) only. `"all"`: every routable link but
   * `data-rivet-prefetch="none"` ones (`rivetRouter({ intentPrefetch: true })`).
   */
  intentPrefetch?: "all" | "marked";
  /** `"never"` / `"always"`: the server entry exports the policy (page requests in the other form answer 308). */
  trailingSlash?: TrailingSlash;
  /** `rivetRouter({ routeRules })`: the server entry exports them (JSON data). */
  routeRules?: Readonly<Record<string, unknown>>;
  /**
   * `rivetRouter({ clientRouter })`: off (the default, every mode but csr) marks the App's router listeners
   * `standalone: false` (alone they do not make a page resumable: inert pages ship zero JS); `true` opts in.
   */
  clientRouter?: boolean;
  /**
   * Document routes (routes-relative page files; `build/reach.ts`): their browser graph reaches a server-only module, so
   * links to them load documents — rows of the client's match table are `_endpoint` (no interception, data request or
   * chunk prefetch) and document prefetch takes them. Absent / empty: output unchanged.
   */
  documents?: readonly string[];
}
export interface Generated {
  /** File name (relative to outDir) → contents. */
  readonly files: Readonly<Record<string, string>>;
  /** Root-relative modules that must compile in resume mode (generated app + route components). */
  readonly resumeModules: readonly string[];
}

const HEADER = "// Generated by @rivetjs/router from the routes directory. Do not edit.\n";

// Characters a browser-serialized `URL.pathname` holds percent-encoded: the WHATWG path percent-encode
// set, non-ASCII, and `%` (decoded text: a literal `%` is written `%25`).
const ENCODED = /[\0- "#%<>?`{}\x7f-\uffff]/;
// RegExp syntax characters (escaped the way `u` / `v` mode RegExps — and URLPattern regexp groups — accept).
const SYNTAX = /[\\^$.*+?()[\]{}|/]/g;
/** One static path segment as a browser-serialized `URL.pathname` holds it, RegExp-escaped. */
function literal(segment: string): string {
  let text: string;
  try {
    text = decodeURIComponent(segment);
  } catch {
    text = segment;
  }
  return [...text]
    .map((char) => (ENCODED.test(char) ? encodeURIComponent(char).replace(/%[\da-f]{2}/gi, (escape) => escape.toUpperCase()) : char))
    .join("")
    .replace(SYNTAX, "\\$&");
}
/** Whether some URL path could match both route patterns (static segments differ → no). */
function overlaps(a: string, b: string): boolean {
  const left = a.split("/").filter(Boolean),
    right = b.split("/").filter(Boolean);
  for (let i = 0; ; i++) {
    const x = left[i],
      y = right[i];
    if (x?.[0] === "*" || y?.[0] === "*") return true;
    if (x === undefined || y === undefined) return x === y;
    if (x[0] !== ":" && y[0] !== ":" && x !== y) return false;
  }
}
type Trie = { end: boolean; splat: boolean; param?: Trie; kids: Map<string, Trie> };
const trie = (): Trie => ({ end: false, splat: false, kids: new Map() });

/** Generated dev helper `<head> = (message) => boolean`: true for a benign browser notice (dropped, not forwarded). */
const DEV_BENIGN = (head: string): string[] => [
  "// Benign browser notices (Chrome / Firefox + Safari texts of the ResizeObserver loop), never an app error: dropped like",
  "// Vite's own overlay and webpack-dev-server do; logged once at debug level.",
  "let benignLogged = false;",
  `${head} = (message: string): boolean => {`,
  "  if (!/^ResizeObserver loop (completed with undelivered notifications|limit exceeded)/.test(message)) return false;",
  '  if (!benignLogged) (benignLogged = true), console.debug("[rivet] ignored benign browser notice: " + message);',
  "  return true;",
  "};",
];
/**
 * Generated dev helper `<head> = (error: unknown) => { message, stack }` for `rivet:client-error`: an Error keeps
 * its message + stack; an `ErrorEvent` whose `error` is null (ResizeObserver loop, cross-origin script) reports its
 * message + source location; any other value (`throw null`, a non-Error rejection) its type + value, with the stack
 * of the reporting site. Was: `String(value)` only ("Browser error: null").
 */
const DEV_DESCRIBE = (head: string): string[] => [
  `${head} = (error: unknown): { message: string; stack?: string } => {`,
  "  if (error instanceof Error) return { message: error.message, stack: error.stack };",
  '  const site = new Error("reported here").stack;',
  '  if (typeof ErrorEvent !== "undefined" && error instanceof ErrorEvent)',
  '    return { message: `${error.message || "Uncaught error"} (${error.filename || "unknown source"}:${error.lineno}:${error.colno}; the error event carries no Error)`, stack: site };',
  "  let value: string;",
  "  try {",
  '    value = typeof error === "string" ? error : JSON.stringify(error) ?? String(error);',
  "  } catch {",
  "    value = String(error);",
  "  }",
  '  return { message: `Non-Error value thrown (${error === null ? "null" : typeof error}): ${value}`, stack: site };',
  "};",
];

/**
 * RegExp source (no anchors, no leading `/`) over `URL.pathname.slice(1)` that matches every path one
 * of `patterns` (route patterns: static segments, `:param`, terminal `*splat`; one optional trailing
 * slash) matches. Shared prefixes are factored (a trie), so the source stays small for large apps.
 * Valid in `u` / `v` mode and as a URLPattern regexp group (`/(source)`); `""`: only `/` matches.
 */
export function routePathRegExp(patterns: readonly string[]): string {
  const root = trie();
  for (const pattern of patterns) {
    let node = root;
    for (const part of pattern === "/" ? [] : pattern.replace(/^\/|\/$/g, "").split("/")) {
      if (node.splat) break;
      if (part[0] === "*") {
        node.splat = true;
        break;
      }
      if (part[0] === ":") node = node.param ??= trie();
      else {
        const key = literal(part);
        let next = node.kids.get(key);
        if (!next) node.kids.set(key, (next = trie()));
        node = next;
      }
    }
    node.end = true;
  }
  // Alternatives for what follows a node's own segment: nothing (or one `/`), or `/` and a child.
  const children = (node: Trie): string[] => [...[...node.kids].map(([key, kid]) => key + rest(kid)), ...(node.param ? ["[^\\/]+" + rest(node.param)] : [])];
  const rest = (node: Trie): string => {
    if (node.splat) return "(?:\\/.*)?";
    const kids = children(node);
    if (!kids.length) return "\\/?";
    const below = "\\/" + (kids.length > 1 ? "(?:" + kids.join("|") + ")" : kids[0]);
    return node.end ? "(?:" + below + "|\\/?)" : below;
  };
  if (root.splat) return ".*";
  return [...children(root), ...(root.end ? [""] : [])].join("|");
}

const str = JSON.stringify;
/** JSX lines nesting `inner` in `providers` ([comment, open tag] pairs), outermost first, at `indent`. */
function wrap(providers: readonly (readonly [string, string])[], inner: string, indent: string): string[] {
  const pad = (n: number) => indent + "  ".repeat(n);
  return [
    ...providers.flatMap(([comment, open], n) => [pad(n) + comment, pad(n) + open]),
    pad(providers.length) + inner,
    ...providers.map((_, n) => pad(providers.length - 1 - n) + "</Provider>"),
  ];
}

/**
 * Derived resume model (server / static modes): `app.tsx`'s default export, the page's independent root boundary. Server:
 * the App with the request's router (`ServerData` comes from the server entry). Browser (its adopt run): the browser
 * router, the payload as `Revived`, and the contexts the server entry provides (navigation state, search params) as the
 * browser's; `ready` loads the page modules of the URL first, so the adopt run renders the route synchronously.
 */
function rootComponent(transitions: boolean, search: boolean, weak: string): string[] {
  const providers: [string, string][] = [
    ...(transitions
      ? [["{/* useNavigation(): the browser's navigation signal. */}", "<Provider token={Navigation} value={navigation}>"] as [string, string]]
      : []),
    ...(search ? [["{/* useSearchParams(): the browser's. */}", "<Provider token={SearchParams} value={searchParams}>"] as [string, string]] : []),
  ];
  return [
    "",
    "/** Derived resume model: the page root (independent boundary: its props are the route payload as data). */",
    "export default function Root(props: { s: RootData | EncodedRoot }) {",
    ...(weak ? [weak] : []),
    "  if (import.meta.env.SSR) return <App router={serverRouter(useContext(ServerData)!.url)} />;",
    "  if (!adopting) ((adopting = true), queueMicrotask(() => (adopting = false)));",
    "  const s = rootPayload(props.s),",
    "    router = browserRouter(),",
    "    data = s.d.slice();",
    "  for (const i of s.n ?? []) data[i] = undefined;",
    "  const server = { data, url: untrack(router.location), ...(s.e ? { error: s.e } : {}), ...(s.a ? { action: s.a } : {}), ...(s.x ? { byURL: s.x } : {}), ...(s.k ? { deps: s.k } : {}) } as ServerRoutePayload;",
    "  // Spent after the adopt task even when no Router level loaded from it (a no-match 404 page): the next load fetches.",
    "  queueMicrotask(() => spent.set(server, true));",
    "  return (",
    "    <Provider token={Revived} value={server}>",
    ...wrap(providers, "<App router={router} />", "      "),
    "    </Provider>",
    "  );",
    "}",
    "/** Before the adopt run: the page modules of the shown URL (a lazy page renders synchronously once loaded), and the built-in",
    " * table decoders when the payload names their chunk (`x`: it holds RegExp / URLSearchParams / binary / error / registerClass",
    " * entries; a module script, as the data endpoint's `_decodeWire`: a failed load leaves the entries undecodable). */",
    "Root.ready = (props: { s?: RootData | EncodedRoot }): Promise<unknown> | undefined => {",
    "  // `/a/index.html` (a static host's file URL) loads the page of `/a/`, as the router renders it.",
    "  _indexURL();",
    "  const page = loadPage(new URL(globalThis.location.href));",
    '  const src = props.s && "t" in props.s ? props.s.x : undefined;',
    '  return src ? Promise.all([page, new Promise((onload) => globalThis.document.head.append(Object.assign(globalThis.document.createElement("script"), { type: "module", src, onload, onerror: onload })))]) : page;',
    "};",
  ];
}

/**
 * RT-DIET2: the document click listener's selector (`_rListen`, loader `data-g`): the links the client router may
 * intercept (`routableAnchor`). A URL with a scheme or `//` is left out too (and a relative one with a `:`): before the
 * runtime runs, it loads its document.
 */
export const LINKS = "a[href]:not([href^='#'],[href*=':'],[href^='//'],[download],[data-rivet-reload],[rel~=external],[target=_blank])";

/** Generate the app, server entry, route table and route types for a scanned table. */
export function generate(table: RouteTable, options: CodegenOptions): Generated {
  const outDir = options.outDir ?? ".rivet";
  const mode = options.mode ?? "server";
  // Router listeners never set the App's client trigger (`standalone: false`; csr: no resume): the derived server keeps a
  // `clientEvent`'s trigger (TOAST-ACTIVE), and a standalone one would boot the router at idle (Z1: it boots on the first
  // link click, `_rListen`, or intent). With `clientRouter: true` the App's record (no `_rWeak`) keeps the page resumable.
  const lone = mode === "csr" ? "" : ", standalone: false";
  // ZERO Z3: with the client router off, the generated Root / App are weak boundaries (`_rWeak`): a page whose only records
  // are theirs ships no tail, loader or runtime — links load documents, as `clientRouter` documents.
  const weak = options.clientRouter === true || mode === "csr" ? "" : "  if (import.meta.env.SSR) _rWeak();";
  // Matched URL paths include the base: `/` → `/app`, `/items/:id` → `/app/items/:id`.
  const base = normalizeBase(options.base);
  const at = (pattern: string) => (base ? (pattern === "/" ? base : base + pattern) : pattern);
  if (mode === "csr") {
    const servers = [
      ...new Set(
        table.routes
          .flatMap((r) => [r, ...r.layouts])
          .flatMap((m) => [m.server, m.inline ? m.page : undefined])
          .filter(Boolean),
      ),
    ];
    if (servers.length) throw new Error(`CSR apps have no server; remove or move these modules: ${servers.join(", ")}`);
  }
  const source = str(mode === "csr" ? "none" : mode);
  const kit = options.head === "components";
  const level = (n: number, jsx: string) => (kit ? `<Provider token={HeadLevel} value={${n}}>${jsx}</Provider>` : jsx);
  const transitions = options.transitions ? (options.transitions === true ? {} : options.transitions) : null;
  const search = options.searchParams === true;
  const forms = options.forms === true;
  const go = options.navigate === true || forms;
  const params = options.params === true;
  const active = options.activeLinks === true;
  // ROUTER-INTENT: intent prefetch is opt-in (`all` / `marked`); off, the intent handler only boots / arms the router.
  const intentPrefetch = options.intentPrefetch === "all" || options.intentPrefetch === "marked" ? options.intentPrefetch : null;
  const slash = options.trailingSlash === "never" || options.trailingSlash === "always" ? options.trailingSlash : null;
  const swap = options.announce === false ? "swapRouteQuiet" : "swapRoute";
  // Server / static modes: the derived resume model (the only one).
  const derived = mode !== "csr";
  // Derived model: the Routers swap through `adoptSwap` (the adopt task's route renders are the page load, not a navigation).
  // Server Router ignores both hooks. Drop their references at build time so SSR does not bundle
  // navigation, scroll restoration, focus management and announcements for each application.
  const navigationProps = (level?: number) => {
    const hold = level === undefined ? "heldRoutes" : `() => heldRoutes(${level})`;
    const browser = derived ? "import.meta.env.SSR ? undefined : " : "";
    return `swap={${browser}${derived ? "adoptSwap" : swap}} hold={${browser}${hold}}`;
  };
  // Derived model: the boundary a Router level renders in (and its ancestors) adopts with its parent, never deferred to
  // idle (DERIVED-C4 dependency facts): its swap and revived loads belong to the page load's adopt task.
  const eager = derived ? "(import.meta.env.SSR && _rEager(), " : "";
  const eagerEnd = derived ? ")" : "";
  const routesDir = options.routesDir.replace(/\/$/, "");
  const fromOut = (path: string) => {
    const relative = posix.relative(outDir, path);
    return relative.startsWith(".") ? relative : "./" + relative;
  };
  const spec = (file: string) => fromOut(posix.join(routesDir, file));
  // One binding per distinct module; ids are stable for a given table.
  const names = new Map<string, string>();
  const bind = (file: string, prefix: string) => {
    let name = names.get(file);
    if (!name) names.set(file, (name = prefix + names.size));
    return name;
  };
  const pages = new Map<string, string>(),
    layouts = new Map<string, string>(),
    specials = new Map<string, string>();
  const servers = new Map<string, string>();
  const uniqueRoutes: RouteEntry[] = [];
  for (const route of table.routes) {
    if (route.page && !pages.has(route.page)) pages.set(route.page, bind(route.page, "Page"));
    for (const layout of route.layouts) if (layout.page && !layouts.has(layout.page)) layouts.set(layout.page, bind(layout.page, "Layout"));
    for (const file of [route.notFound, route.error]) if (file && !specials.has(file)) specials.set(file, bind(file, "Special"));
    for (const file of [route.server, ...route.layouts.map((l) => l.server)]) if (file && !servers.has(file)) servers.set(file, "server" + servers.size);
    uniqueRoutes.push(route);
  }
  for (const file of [table.notFound, table.error, ...(table.notFounds ?? []).map((n) => n.page)])
    if (file && !specials.has(file)) specials.set(file, bind(file, "Special"));
  const pageIndex = new Map([...pages.keys()].map((file, i) => [file, i]));
  const errorViews = new Set([table.error, ...table.routes.map((r) => r.error)].filter(Boolean));

  // --- app.tsx: universal component tree (server render + resumed browser navigation).
  const pageRoutes = uniqueRoutes.filter((route) => route.page);
  // The root `_layout` wraps the routes region and stays mounted; nested layouts persist as levels
  // (`levelView`). Layout props are accessors of App-level signals the route loads update.
  const rootLayout =
    pageRoutes.length && pageRoutes.every((r) => r.layouts[0]?.page && !r.layouts[0].page.includes("/")) ? pageRoutes[0]!.layouts[0]!.page : undefined;
  // Root layout with server exports (sibling or in-file): error renders carry its data only when its loader succeeded.
  const rootLayoutServer = rootLayout ? Boolean(pageRoutes[0]!.layouts[0]!.server || pageRoutes[0]!.layouts[0]!.inline) : false;
  // The page (layouts are levels around it, see `levelView`).
  // Data-driven: `Page` / `depth` are the matched table row's (see `routeTable`).
  // Live pages (`export const live = true`): `data` is an accessor the
  // App refreshes in place on same-URL revalidation (`_serveLive`); hoisted, so the prop stays static.
  const live = pageRoutes.filter((route) => route.live);
  // Fill routes (`export const fill = true` in the page or a layout): their regions carry `data-rivet-fill`. Constant
  // when every route fills (no router read: a static page stays 0 JS), else `_fill` follows the location.
  const routeFills = (route: RouteEntry): boolean => !!route.fill || route.layouts.some((layout) => layout.fill);
  const anyFill = pageRoutes.some(routeFills);
  const mixedFill = anyFill && !pageRoutes.every(routeFills);
  const fillAttr = !anyFill ? "" : mixedFill ? " data-rivet-fill={fill()}" : ' data-rivet-fill=""';
  const pageData = live.length ? "data" : "result.data[depth]";
  const pageView = (): string => {
    const jsx = kit
      ? `<Provider token={HeadLevel} value={depth}><Page data={${pageData}} params={match.params} url={match.url} /></Provider>`
      : `<Page data={${pageData}} params={match.params} url={match.url} />`;
    // `useParams()` in the page: this render's params (the page re-renders per navigation).
    return params ? `<Provider token={RouteParamsContext} value={signal(match.params)}>${jsx}</Provider>` : jsx;
  };
  // Layout table: every layout of a page route (id = `/` + folder); persisted ones (with a component,
  // except the root layout outside the routes) render as levels with their own Router region.
  const layoutKey = (module: RouteModule) => posix.dirname(module.page ?? module.server ?? "");
  const layoutIndex = new Map<string, number>();
  const layoutModulesList: RouteModule[] = [];
  for (const route of pageRoutes)
    for (const layout of route.layouts) if (!layoutIndex.has(layoutKey(layout))) layoutIndex.set(layoutKey(layout), layoutModulesList.push(layout) - 1);
  const indexOf = (module: RouteModule) => layoutIndex.get(layoutKey(module))!;
  const persistedByRoute = new Map(
    pageRoutes.map((route) => [route, route.layouts.flatMap((layout, at) => (layout.page && layout.page !== rootLayout ? [at] : []))]),
  );
  const persisted = (route: RouteEntry): number[] => persistedByRoute.get(route)!;
  const useNest = layoutModulesList.length > 0;
  // Data requests name the layouts whose data the client keeps (only layouts with server exports load).
  const keeps = mode === "server" && layoutModulesList.some((layout) => layout.server || layout.inline);
  const levels = Math.max(0, ...pageRoutes.map((route) => persisted(route).length));
  const nested = levels > 0;
  const folderParams = (folder: string) =>
    folder === "." ? [] : folder.split("/").flatMap((part) => /^\[{1,2}(?:\.\.\.)?([A-Za-z_$][\w$]*)\]{1,2}$/.exec(part)?.slice(1) ?? []);
  const layoutTable = {
    ids: [...layoutIndex.keys()].map((folder) => (folder === "." ? "/" : "/" + folder)),
    params: [...layoutIndex.keys()].map(folderParams),
    kind: layoutModulesList.map((layout) => (layout.page ? 1 : 0) | (layout.server || layout.inline ? 2 : 0)),
    root: rootLayout ? indexOf(pageRoutes[0]!.layouts[0]!) : -1,
    routes: pageRoutes.map((route) => [at(route.pattern), route.layouts.map(indexOf)]),
  };
  const routeIndices = new Map<RouteEntry, number>();
  pageRoutes.forEach((route, i) => {
    if (!routeIndices.has(route)) routeIndices.set(route, i);
  });
  const routeIndex = (route: RouteEntry) => routeIndices.get(route)!;
  const slot = (i: number) => `nest.l[${i}]!`;
  // Level `k` of `route`: its persisted layout at that depth around the next level's Router, or the page.
  // Entering level `k + 1`: the persisted layout `i` (at depth `at`) around the next level's Router.
  // One shared view per (k, i, at) — `enter<j>` in App — instead of one copy per route.
  const enterKey = (route: RouteEntry, k: number): string | null => {
    const chain = persisted(route);
    if (k === chain.length) return null;
    return `${k}:${indexOf(route.layouts[chain[k]!]!)}:${chain[k]}`;
  };
  const enterView = (key: string): string => {
    const [k, i, at] = key.split(":").map(Number) as [number, number, number];
    const name = layouts.get(layoutModulesList[i]!.page!)!;
    const inner = `<div data-rivet-outlet="${k + 1}"${fillAttr}><Router router={${eager}_level(router, nest, ${k + 1}, t)${eagerEnd}} routes={routes${i}} ${navigationProps(k + 1)} notFound={() => null} /></div>`;
    const view = level(at, `<${name} data={${slot(i)}.d} params={${slot(i)}.p} url={${slot(i)}.u}>${inner}</${name}>`);
    return `_enter(${k}, result, url, (t) => ${params ? `<Provider token={RouteParamsContext} value={${slot(i)}.p}>${view}</Provider>` : view})`;
  };
  const rootNotFound = table.notFound ? specials.get(table.notFound) : undefined;
  // Failed loads render the route's nearest `_404` (404) or `_error` (anything else).
  // One shared view per distinct (`_404`, `_error`) pair — `fail<j>` in App — instead of one copy per route.
  const failureKey = (route: RouteEntry): string => `${route.notFound ?? ""}|${route.error ?? ""}`;
  const failureView = (key: string): string => {
    const [notFoundFile, errorFile] = key.split("|");
    const notFound = notFoundFile ? specials.get(notFoundFile) : undefined;
    const error = errorFile ? specials.get(errorFile) : undefined;
    const errorView = error
      ? `<${error} error={failure} />`
      : `<p role="alert">{isHttpError(failure) && failure.expose ? failure.message : "Something went wrong"}</p>`;
    return notFound ? `isHttpError(failure) && failure.status === 404 ? <${notFound} url={url} /> : ${errorView}` : errorView;
  };
  // Unmatched URLs: the `_404` of the longest matching folder prefix, else the root one.
  let unmatched = rootNotFound ? `<${rootNotFound} url={url} />` : `<p role="status">Page not found.</p>`;
  for (const { prefix, page } of [...(table.notFounds ?? [])].reverse())
    unmatched = `url.pathname === ${str(at(prefix))} || url.pathname.startsWith(${str(at(prefix) + "/")}) ? <${specials.get(page)} url={url} /> : ${unmatched}`;
  // Route tables, one per Router level: `paths` (compiled once per process: module constants) and
  // rows [route index, data depth, page, enter view (-1: the page), failure view]. Each level's
  // `{ paths, route }` defines only the matched route per request; its load / render read the row.
  const failureKeys = [...new Set(pageRoutes.map(failureKey))];
  const failureIndices = new Map(failureKeys.map((key, i) => [key, i]));
  const enterIndices = new Map<string, number>();
  type Level = { name: string; k: number; routes: RouteEntry[] };
  const levelTables = new Map<string, Level>();
  for (const route of pageRoutes) {
    const chain = persisted(route);
    for (let k = 0; k < chain.length; k++) {
      const key = enterKey(route, k)!;
      if (!enterIndices.has(key)) enterIndices.set(key, enterIndices.size);
      const i = indexOf(route.layouts[chain[k]!]!);
      const pair = `${i}:${k + 1}`;
      let table = levelTables.get(pair);
      if (!table) levelTables.set(pair, (table = { name: String(i), k: k + 1, routes: [] }));
      table.routes.push(route);
    }
  }
  const enterKeys = [...enterIndices.keys()];
  const tables: Level[] = [{ name: "", k: 0, routes: pageRoutes }, ...levelTables.values()];
  // Z5: route table columns [route id, data depth, page, enter view, failure view] per level, each as code: a literal when
  // every row has the same value, `n` (the row index) when it equals the row, else a per-level array `R<level>_<c>`
  // (columns, not rows: the App chunk grows by a few bytes per route, not by a row literal per route).
  const columnDecls: string[] = [];
  const column = (values: readonly number[], name: string): string => {
    if (values.length && values.every((value) => value === values[0])) return String(values[0]);
    if (values.every((value, i) => value === i)) return "n";
    columnDecls.push(`const ${name}: readonly number[] = ${str(values)};`);
    return `${name}[n]!`;
  };
  const columnsOf = ({ name, k, routes }: Level): string[] =>
    [
      routes.map(routeIndex),
      routes.map((route) => route.layouts.length),
      routes.map((route) => pageIndex.get(route.page!)!),
      routes.map((route) => {
        const enter = nested ? enterKey(route, k) : null;
        return enter === null ? -1 : enterIndices.get(enter)!;
      }),
      routes.map((route) => failureIndices.get(failureKey(route))!),
    ].map((values, c) => column(values, `R${name}_${c}`));
  const columns = new Map(tables.map((table) => [table, columnsOf(table)]));
  const topPage = columns.get(tables[0]!)![2]!;
  // Layout chains of the top-level rows (`NEST.routes`, same order as `PATHS`): one shared array per distinct chain.
  const chainIndices = new Map<string, number>();
  const routeChains = pageRoutes.map((route) => {
    const chain = str(route.layouts.map(indexOf));
    if (!chainIndices.has(chain)) chainIndices.set(chain, chainIndices.size);
    return chainIndices.get(chain)!;
  });
  const chains = [...chainIndices.keys()];
  const chain = column(routeChains, "R_L");
  // Shared views reachable from a level's rows (a single one is called directly).
  const pick = (indices: number[], call: (j: number) => string, at: string): string =>
    indices.slice(0, -1).reduceRight((rest, j) => `${at} === ${j} ? ${call(j)} : ${rest}`, call(indices.at(-1)!));
  const routeTableOf = (table: Level): string => {
    const { name, k, routes } = table;
    const col = columns.get(table)!;
    const fails = [...new Set(routes.map((route) => failureIndices.get(failureKey(route))!))].sort((a, b) => a - b);
    const enters = nested
      ? [...new Set(routes.map((route) => enterKey(route, k)).filter((key) => key !== null))].map((key) => enterIndices.get(key)!).sort((a, b) => a - b)
      : [];
    const pageRows = routes.some((route) => !nested || enterKey(route, k) === null);
    const enter = enters.length ? pick(enters, (j) => `enter${j}(result, match.url)`, col[3]!) : "";
    const page = [
      `          const Page = page(${col[2]}), depth = ${col[1]};`,
      ...(live.length ? [`          const data = LIVE.includes(${col[2]}) ? _livePage(live, result.data[depth], match.url, depth) : result.data[depth];`] : []),
      `          return ${pageView()};`,
    ];
    const view = !enters.length ? page : pageRows ? [`          if (${col[3]} >= 0) return ${enter};`, ...page] : [`          return ${enter};`];
    // The generated server entry always provides ServerData. Only browser navigations need to fetch it.
    const land = useNest ? `(result) => _landed(nest, NEST, ${k}, ${col[0]}, result, match)` : "(result) => result";
    const ok = `(data) => loaded(${kit ? `applyRouteHead(data, ${col[1]})` : "data"})`;
    // Derived model: the browser's adopt run answers each level's first load from the revived payload (`Root`).
    const served = derived ? `import.meta.env.SSR ? _ssrLevel(work, ${ok}, failed, ${land}) : revived(work, ${ok}, failed, ${land}) ?? ` : "";
    const fetch =
      `Promise.all([routeData(work, match, router, ${source}${keeps ? ", _keepIds(nest, NEST, match.url)" : ""}), loadPage(match.url)${transitions ? ", transitions()" : ""}])` +
      (mode === "csr"
        ? // CSR: no server writes the head; the route's modules give it (`_csrHead`: title, the merged head for the kit).
          `.then(([data, page]) => ${transitions ? "(_routeModule(page), " : ""}_csrHead(data, HEADS[${col[0]}]!, page, match${kit ? ", rankMerge" : ""})${transitions ? ")" : ""})`
        : `.then(([data${transitions ? ", page" : ""}]) => ${transitions ? "(_routeModule(page), data)" : "data"})`) +
      `${kit ? `.then((result) => applyRouteHead(result, ${col[1]}))` : ""}.then(loaded, failed)${useNest ? `.then((result) => _landed(nest, NEST, ${k}, ${col[0]}, result, match))` : ""}`;
    const load = served + fetch;
    return [
      `  const routes${name} = {`,
      `    paths: PATHS${name},`,
      `    route: (n: number) =>`,
      `      defineRoute(PATHS${name}[n]!, {`,
      `        load: (work, match) => ${nested ? `_take<Loaded>(${k}, match.url) ?? (${load})` : load},`,
      `        render: (result, match) => {`,
      `          if (result.failure !== undefined) return ${pick(fails, (j) => `fail${j}(result.failure, match.url)`, col[4]!)};`,
      ...view,
      `        },`,
      `      }),`,
      `  };`,
    ].join("\n");
  };
  // Endpoint routes (no page) before a dynamic page pattern, as [index in the client's match order, pattern]:
  // the page pattern alone would claim their URLs for client navigation (the server answers the endpoint).
  const shadowed: [number, string][] = [];
  // Document routes (server reach): their rows in the client's match table (top-level `PATHS` index, before the splices).
  const documentFiles = new Set(options.documents ?? []);
  const documentRows = pageRoutes.flatMap((route, n) => (documentFiles.has(route.page!) ? [n] : []));
  table.routes.forEach((route, i) => {
    if (!route.page && table.routes.slice(i + 1).some((later) => later.page && /[:*]/.test(later.pattern) && overlaps(later.pattern, route.pattern)))
      shadowed.push([table.routes.slice(0, i).filter((before) => before.page).length + shadowed.length, at(route.pattern)]);
  });
  // Single static page route, server/static mode, nothing navigating in place (Z1): no client router events.
  const single = mode !== "csr" && pageRoutes.length === 1 && !/[:*]/.test(pageRoutes[0]!.pattern) && !go && !search && !active && !nested && !live.length;
  // Live pages in a single-level app: the top Router keys on the live slot (search-only navigations of the shown
  // live page refresh it in place); the first navigation entry point starts the key's location sync (`_armLive`).
  const liveTop = live.length > 0 && !nested;
  const liveArm = liveTop ? `_armLive(router, live${useNest ? ", nest, NEST" : ""})` : "";
  // Navigation entry points (link click, popstate, navigate()) start the route effects first (`arm`); with forms,
  // they install the router brand (`_brand(_go)`) before anything else (warmed data, queued requests).
  const brand = forms ? "_brand(_go)" : "";
  const armed = (call: string): string =>
    nested || active || liveTop || forms ? `(${[brand, nested || active ? "arm()" : "", liveArm].filter(Boolean).join(", ")}, ${call})` : call;
  const liveImports = live.length
    ? (go ? "_serveLive, " : "") + "_live, _livePage, " + (liveTop ? "_liveRouter, _armLive, " : nested ? "_liveLevels, " : "")
    : go
      ? "_serve, "
      : "";
  const app = [
    HEADER,
    `/// <reference types="vite/client" />`,
    ...(derived
      ? [`import { ${useNest || (pageRoutes.length && params) ? "signal, " : ""}createContext, untrack, useContext, type Context } from "@rivetjs/reactivity";`]
      : useNest
        ? [`import { signal, useContext } from "@rivetjs/reactivity";`]
        : pageRoutes.length && params
          ? [`import { signal } from "@rivetjs/reactivity";`]
          : []),
    `import { Router, defineRoute, lazyComponent${single && !go ? "" : ", clientEvent"}${kit || (pageRoutes.length && params) || derived ? ", Provider" : ""} } from "@rivetjs/runtime/dom";`,
    ...(kit ? [`import { HeadLevel, applyRouteHead } from "@rivetjs/kit";`] : []),
    ...(kit && mode === "csr" ? [`import { rankMerge } from "@rivetjs/router/head";`] : []),
    ...(derived
      ? [
          `import { _indexURL, createRouter as browserRouter, type BrowserRouter } from "@rivetjs/runtime/router/dom";`,
          `import { createRouter as serverRouter } from "@rivetjs/runtime/router/server";`,
          `import { createDecoder, _useTableDecoder } from "@rivetjs/runtime/resume-format";`,
          `import { _rEager${weak ? ", _rWeak" : ""} } from "@rivetjs/runtime/derived-eager";`,
          ...(transitions ? [`import { Navigation, navigation } from "@rivetjs/router/navigation";`] : []),
          ...(search ? [`import { SearchParams, searchParams } from "@rivetjs/router/search";`] : []),
        ]
      : [`import type { BrowserRouter } from "@rivetjs/runtime/router/dom";`]),
    `import { routeData, ${mode === "csr" ? "" : "_ssrLevel, "}${swap}, heldRoutes, preloadPage, ${single ? "" : "interceptClick, notePopstate, "}${single || mode === "csr" ? "" : "_onStopped, "}${liveImports}${pageRoutes.length && params ? "RouteParamsContext, " : ""}${mode === "csr" || single || !intentPrefetch ? "" : "prefetchData, "}${single || !intentPrefetch ? "" : "prefetchModule, "}loadModule${single || !(intentPrefetch || transitions) ? "" : ", routableAnchor"}${useNest || derived ? ", ServerData" : ""}${derived ? ", type ServerRoutePayload" : ""}${useNest ? ", _layouts, _landed" + (keeps ? ", _keepIds" : "") + (nested ? ", _level, _enter, _take, _sync" : "") + ", type LayoutTable" : ""}${transitions ? ", _routeModule" : ""}${active ? ", onNavigate, _markActive" : ""}${nested || active ? ", _arm" : ""}${shadowed.length || documentRows.length ? ", _endpoint" : ""}${forms && !single ? ", _brand, _go" : ""}${mode === "csr" ? ", _csrHead" : ""}${mixedFill ? ", _fill" : ""} } from "@rivetjs/router/client";`,
    ...(anyFill ? [`import "./fill.css";`] : []),
    `import { ${derived ? "HttpError, " : ""}isHttpError } from "@rivetjs/router";`,
    "",
    "// Route modules as this file renders them (strict-safe whatever props they declare): data comes",
    "// from loaders (untyped here), layout props are accessors.",
    "type PageProps = { data: any; params: any; url: URL };",
    "type LayoutProps = { data: () => any; params: () => any; url: () => URL; children?: any };",
    ...(specials.size ? ["type NotFoundProps = { url: URL };", "type ErrorProps = { error: any };"] : []),
    ...[...layouts].flatMap(([file, name]) =>
      mode === "csr"
        ? [`import * as ${name}$ from ${str(spec(file))};`, `const ${name}: (props: LayoutProps) => unknown = ${name}$.default;`]
        : [`import ${name}$ from ${str(spec(file))};`, `const ${name}: (props: LayoutProps) => unknown = ${name}$;`],
    ),
    ...[...specials].flatMap(([file, name]) => [
      `import ${name}$ from ${str(spec(file))};`,
      `const ${name}: (props: ${errorViews.has(file) ? "ErrorProps" : "NotFoundProps"}) => unknown = ${name}$;`,
    ]),
    // Page chunks load on navigation intent (hover/focus), not all at once when the page resumes.
    // Z5: one import per page file in a table; a page's lazy component is created on its first use.
    // Untyped table: each importer keeps its module's own type (checked against PageProps at `lazyComponent`).
    `const PAGES = [${[...pages.keys()].map((file) => `() => import(${str(spec(file))})`).join(", ")}];`,
    "const views: ((props: PageProps) => unknown)[] = [];",
    "const page = (i: number): ((props: PageProps) => unknown) => (views[i] ??= lazyComponent<PageProps>(PAGES[i]!));",
    ...(live.length
      ? [
          "// Live pages (page indices): `data` is an accessor, revalidated in place.",
          `const LIVE: readonly number[] = ${str([...new Set(live.map((route) => pageIndex.get(route.page!)!))])};`,
        ]
      : []),
    ...(mode === "csr"
      ? [
          "// CSR: the layout modules of each route (route index), outermost first, for its head (`_csrHead`).",
          `const HEADS: readonly (readonly unknown[])[] = [${pageRoutes.map((route) => "[" + route.layouts.flatMap((layout) => (layout.page ? [layouts.get(layout.page)! + "$"] : [])).join(", ") + "]").join(", ")}];`,
        ]
      : []),
    "// Route tables per Router level (see App): paths + the columns that differ per row (route index, data depth, page,",
    "// enter view, failure view; constant columns are inlined).",
    ...tables.map((table) => `const PATHS${table.name}: readonly string[] = ${str(table.routes.map((route) => at(route.pattern)))};`),
    ...columnDecls,
    ...(useNest
      ? [
          `const CHAINS: readonly (readonly number[])[] = [${chains.join(", ")}];`,
          `const NEST: LayoutTable = { ${Object.entries(layoutTable)
            .filter(([key]) => key !== "routes")
            .map(([key, value]) => `${key}: ${str(value)}`)
            .join(", ")}, routes: PATHS.map(${/\bn\b/.test(chain) ? "(path, n)" : "(path)"} => [path, CHAINS[${chain}]!]) };`,
        ]
      : []),
    ...(shadowed.length || documentRows.length
      ? [
          `const modules: (readonly [string, () => unknown])[] = PATHS.map(${/\bn\b/.test(topPage) ? "(path, n)" : "(path)"} => [path, () => preloadPage(page(${topPage}), PAGES[${topPage}]!)]);`,
          ...(documentRows.length
            ? [
                "// Document routes (their browser graph reaches a server-only module): the browser loads their documents.",
                `for (const n of ${str(documentRows)} as const) modules[n] = [PATHS[n]!, _endpoint];`,
              ]
            : []),
          ...(shadowed.length
            ? [
                "// Endpoints the server matches before a dynamic page pattern that also fits them: the browser loads them.",
                `for (const [at, path] of ${str(shadowed)} as const) modules.splice(at, 0, [path, _endpoint]);`,
              ]
            : []),
        ]
      : [
          `const modules: readonly (readonly [string, () => unknown])[] = PATHS.map(${/\bn\b/.test(topPage) ? "(path, n)" : "(path)"} => [path, () => preloadPage(page(${topPage}), PAGES[${topPage}]!)]);`,
        ]),
    "/** Import the page module for `url` (dev mounts after it, so lazy pages render without a fallback frame). */",
    "export const loadPage = (url: URL): Promise<unknown> | undefined => loadModule(url, modules);",
    ...(transitions
      ? [
          "// Route transitions + pending UI: loaded on the first navigation intent (browser only).",
          `const transitions = () => (typeof document === "undefined" ? undefined : import("@rivetjs/router/transitions").then((m) => m.install(${str(transitions)})));`,
        ]
      : []),
    "",
    `export type AppRouter = Pick<BrowserRouter, "location"> & Partial<Pick<BrowserRouter, "navigate">>;`,
    "",
    "type Loaded = { data: readonly unknown[]; failure?: undefined } | { data: readonly unknown[]; failure: unknown };",
    "const loaded = (result: { data: readonly unknown[] }): Loaded => result;",
    "/** Dev: send a browser route error to Vite's error overlay (`rivet:client-error`); builds drop it. */",
    "export const _devError = (error: unknown): void => {",
    "  if (!import.meta.hot) return;",
    "  const report = _devDescribe(error);",
    '  if (!_devBenign(report.message)) import.meta.hot.send("rivet:client-error", report);',
    "};",
    // Module-local (ZERO Z5): only `_devError` reads them, so production builds (`import.meta.hot` undefined) drop both.
    ...DEV_BENIGN("const _devBenign"),
    ...DEV_DESCRIBE("const _devDescribe"),
    "// Dev: failures that are not HTTP errors (data decode, page chunk loads) also reach the overlay.",
    "const failed = (cause: unknown): Loaded => {",
    '  if (import.meta.hot && typeof document !== "undefined" && !isHttpError(cause) && (cause as Error | undefined)?.name !== "AbortError") _devError(cause);',
    '  return { data: [], failure: cause ?? new Error("Route failed") };',
    "};",
    ...(derived
      ? [
          "",
          "// Derived resume model: `Root`'s props carry the route payload as data (the page's independent root boundary). In the",
          "// browser its adopt run provides it as `Revived`; the Router levels' loads of that adopt (one synchronous task: the",
          "// probe and adopt runs of every unit) answer from it (the server's chain on the same data, as `_ssrLevel`); once the",
          "// task is over it is spent and every load (navigation, revalidation) fetches.",
          "type RootData = { d: unknown[]; n?: readonly number[]; e?: { readonly status: number; readonly message: string }; a?: unknown; x?: readonly number[]; k?: unknown };",
          "// A payload that is not JSON data (Date, Map, BigInt, registerClass instances, …) arrives as its resume table (server `_rData`).",
          "type EncodedRoot = { t: unknown[]; r: number; x?: string };",
          'const rootPayload = (s: RootData | EncodedRoot): RootData => ("t" in s ? (createDecoder(s.t).get(s.r) as RootData) : s);',
          "// Streamed `Async` values that are not JSON data (a deferred loader's Date, Map, …) decode with the same decoder.",
          "if (!import.meta.env.SSR) _useTableDecoder();",
          "const Revived = createContext<ServerRoutePayload | null>(null);",
          "const spent = new WeakMap<object, boolean>();",
          "const revived = <R, T>(work: { get<V>(token: Context<V>): V }, ok: (data: ServerRoutePayload) => R, fail: (cause: unknown) => R, land: (result: R) => T): T | undefined => {",
          "  if (import.meta.env.SSR) return undefined;",
          "  const server = work.get(Revived);",
          "  if (!server || spent.get(server)) return undefined;",
          "  if (!spent.has(server)) (spent.set(server, false), queueMicrotask(() => spent.set(server, true)));",
          "  let result: R;",
          "  try {",
          "    result = server.error ? fail(new HttpError(server.error.status, server.error.message)) : ok(server);",
          "  } catch (cause) {",
          "    result = fail(cause);",
          "  }",
          "  return land(result);",
          "};",
          "// The adopt task's Router renders (probe + adopt runs of `Root`) are the page load: no scroll / focus / announce.",
          "let adopting = false;",
          `const adoptSwap = (apply: () => void, next: ParentNode): void => (adopting ? apply() : ${swap}(apply, next));`,
        ]
      : []),
    "",
    "/** File-routed application: layouts wrap pages; client navigation fetches route data from the server. */",
    "export function App({ router }: { router: AppRouter }) {",
    ...(derived && weak ? [weak] : []),
    ...(mixedFill ? [`  const fill = _fill(router, ${str(pageRoutes.map((route) => [at(route.pattern), routeFills(route) ? 1 : 0]))});`] : []),
    ...(useNest
      ? [
          "  // Layout props are App-level signals (resume state carries them): the request's data on the",
          "  // server, then each navigation's; kept layouts keep theirs. Level keys drive the nested Routers.",
          `  const server = useContext(ServerData)${derived ? " ?? useContext(Revived)" : ""};`,
          `  const nest = _layouts(server, router, NEST, ${nested ? levels + 1 : 0});`,
        ]
      : []),
    ...(single
      ? [
          "  // One static page route and no navigate()/search params: nothing to route to in the browser, so no",
          "  // click interception / intent listener / popstate listener (links load documents; the runtime stays",
          "  // unloaded until an interaction needs it).",
        ]
      : [
          // Z1: nothing of the router loads at idle. `preload: "intent"` listeners don't boot a resumed page: the
          // loader holds the first root-relative link click, loads this chunk and replays the click (intent on a
          // link boots it; it prefetches only with `intentPrefetch`); the listeners attach whenever the runtime starts.
          ...(live.length
            ? [
                "  // The shown live page's data signal: same-URL revalidations refresh it in place.",
                `  const live = _live(${source}${liveTop ? ", router" : ""});`,
              ]
            : []),
          "  // Router listeners load on interaction: the resume loader holds a cold link click until they attach.",
          ...(nested || active
            ? [
                "  // Route effects (nested level sync, `<Link active>` re-marking) start with the first navigation, not at load.",
                ...(nested && live.length ? ["  // Level sync: a search-only change of the shown live page moves no level key (refreshed in place)."] : []),
                `  const arm = () => _arm(router${nested ? `, () => _sync(router, nest, NEST${live.length ? ", (from, url) => _liveLevels(router, live, nest, NEST, from, url)" : ""})` : ""}${active ? ", () => onNavigate(() => _markActive)" : ""});`,
              ]
            : []),
          // URLs no page route matches (endpoints, files, other apps on the origin) are not intercepted: documents.
          // ROUTER-LAZY: `match` — clicks / intent outside links (a signal handler's button, plain text) never load
          // this chunk.
          `  clientEvent(document, "click", (event: MouseEvent) => ${armed("interceptClick(event, router, modules)")}, { preload: "intent", match: "a"${lone} });`,
          // A link's own handler that stops propagation (a cdk Link's press) hides the click from the bubbling listener
          // above on a resumed page (a cold click's replay runs it first; a live one runs in the derived runtime's delegated
          // listener). This capture listener takes exactly those clicks (`_onStopped`: stopped already, or once a later
          // handler stops it): same-page `#hash` focus, client navigation (resume fuzz T31 /links).
          ...(mode === "csr"
            ? []
            : [
                `  clientEvent(document, "click", (event: MouseEvent) => _onStopped(event, () => ${armed("interceptClick(event, router, modules)")}), { capture: true, preload: "intent", match: "a"${lone} });`,
              ]),
          // ROUTER-INTENT: the intent listeners stay without prefetch (the loader boots the router on link intent, Z1);
          // prefetch of the target's data + page chunk only with `intentPrefetch` (`all`: unless `none`; `marked`: `intent`).
          `  const intent = (${intentPrefetch || transitions ? "event: Event" : ""}) => {`,
          ...(forms ? [`    _brand(_go);`] : []),
          // Z1: the loader boots the router on link intent; the nested-layout / active-link effects arm then.
          ...(nested || active ? [`    arm();`] : []),
          ...(intentPrefetch || transitions ? [`    const anchor = routableAnchor(event, modules);`] : []),
          ...(transitions ? [`    if (anchor) transitions();`] : []),
          ...(intentPrefetch
            ? [
                intentPrefetch === "all"
                  ? `    if (!anchor || anchor.getAttribute("data-rivet-prefetch") === "none") return;`
                  : `    if (anchor?.getAttribute("data-rivet-prefetch") !== "intent") return;`,
                `    const url = new URL(anchor.href);`,
                `    prefetchModule(url, modules);`,
                ...(mode === "csr" ? [] : [`    prefetchData(url, ${source}${keeps ? ", _keepIds(nest, NEST, url)" : ""});`]),
              ]
            : []),
          `  };`,
          `  clientEvent(document, "pointerover", intent, { passive: true, preload: "intent", match: "a"${lone} });`,
          `  clientEvent(document, "focusin", intent, { preload: "intent", match: "a"${lone} });`,
          `  clientEvent(window, "popstate", (event: PopStateEvent) => ${armed("notePopstate(event)")}, { preload: "intent"${lone} });`,
        ]),
    ...(go
      ? [
          "  // navigate() / invalidate() from anywhere reach this router.",
          // Server apps with layouts: `invalidate(key)` keeps loaders using the layout state (deps, kept data).
          `  clientEvent(document, "rivet:go", () => ${armed(live.length ? `_serveLive(router, live${useNest ? ", nest, NEST" : ""})` : `_serve(router${useNest && mode === "server" ? ", nest, NEST" : ""})`)}, { preload: "intent"${lone} });`,
        ]
      : []),
    ...(rootLayout
      ? [
          "  // The root layout wraps the routes region and stays mounted.",
          `  const layoutData = ${slot(layoutTable.root)}.d, layoutURL = ${slot(layoutTable.root)}.u, noParams = ${slot(layoutTable.root)}.p;`,
        ]
      : []),
    "  // Shared failure views (nearest `_404` for 404s, else `_error` / a generic alert) and level views.",
    ...failureKeys.map((key, j) => `  const fail${j} = (failure: unknown, url: URL) => ${failureView(key)};`),
    // One Router per persisted layout (innermost first), then the top-level routes; a level's enter
    // views (around the next level's Router) come right before the table that uses them.
    ...[...tables.slice(1)]
      .sort((a, b) => b.k - a.k)
      .concat(tables[0]!)
      .flatMap((table, index, all) => [
        ...(all.findIndex((other) => other.k === table.k) === index
          ? enterKeys.flatMap((key, j) =>
              Number(key.split(":")[0]) === table.k ? [`  const enter${j} = (result: Loaded, url: URL) => ${enterView(key)};`] : [],
            )
          : []),
        routeTableOf(table),
      ]),
    // The Router sits directly inside an element so the compiler makes it (and `routes`) a resumable
    // region; the root layout wraps it outside that region and stays mounted.
    ...(derived ? ["  // Derived model: built where it renders (inside the root layout's adopt run), not passed in ready-made."] : []),
    `  const view = ${derived ? "() => " : ""}<div data-rivet-routes=""${go ? ' data-rivet-go=""' : ""}${fillAttr}><Router router={${eager}${nested ? "_level(router, nest, 0, 0)" : liveTop ? "_liveRouter(router, live)" : "router"}${eagerEnd}} routes={routes} ${navigationProps()} notFound={(url) => (${unmatched})} /></div>;`,
    !rootLayout
      ? `  return view${derived ? "()" : ""};`
      : rootLayoutServer
        ? "  // Server error renders carry the root layout's data when its loader succeeded; else no root layout.\n" +
          `  return server?.error && !server.data.length ? view${derived ? "()" : ""} : ${level(0, `<${layouts.get(rootLayout)} data={layoutData} params={noParams} url={layoutURL}>{view${derived ? "()" : ""}}</${layouts.get(rootLayout)}>`)};`
        : `  return ${level(0, `<${layouts.get(rootLayout)} data={layoutData} params={noParams} url={layoutURL}>{view${derived ? "()" : ""}}</${layouts.get(rootLayout)}>`)};`,
    "}",
    ...(derived ? rootComponent(transitions !== null, search, weak) : []),
    "",
  ].join("\n");

  // --- routes.ts: server route table (server modules load lazily, once per process in builds).
  // Every server loader returns a normalized `ServerModule` (exports found by tag, `server/module.ts`).
  let serverUsed = false;
  const serverModule = (file: string | undefined) => {
    if (!file) return "undefined";
    serverUsed = true;
    return `once(async () => serverExports(await import(${str(spec(file))}), ${str(posix.join(routesDir, file))}, true))`;
  };
  // Layouts are static imports of the app already; pages stay lazy.
  const layoutModules = new Map([...layouts.keys()].map((file, i) => [file, "L" + i]));
  // In-file server exports (`load(…)`, `onGet(…)`… calls): normalized from the page/layout module by tag,
  // merged with a sibling `*.server.ts` when there is one. Sibling-only routes load the sibling raw.
  let mergeUsed = false;
  const serverOf = (module: RouteModule, layout: boolean): string => {
    if (!module.inline || !module.page) return serverModule(module.server);
    serverUsed = true;
    if (module.server) mergeUsed = true;
    const own = layout ? layoutModules.get(module.page)! : `await import(${str(spec(module.page))})`;
    const files = str([posix.join(routesDir, module.page), module.server ? posix.join(routesDir, module.server) : ""]);
    return module.server
      ? `once(async () => mergeServer(${own}, await import(${str(spec(module.server))}), ${files}))`
      : `once(async () => serverExports(${own}, ${str(posix.join(routesDir, module.page))}))`;
  };
  const routes = [
    HEADER,
    `/// <reference types="vite/client" />`,
    `import type { AppRoute } from "@rivetjs/router/server";`,
    ...[...layoutModules].map(([file, name]) => `import * as ${name} from ${str(spec(file))};`),
    "",
    "// Builds: a module loads once and later requests reuse it. Dev: every request imports (Vite serves",
    "// the current version after an edit, so nothing stale is pinned).",
    "const once = <T>(load: () => Promise<T>): (() => Promise<T>) => {",
    "  if (import.meta.env.DEV) return load;",
    "  let loaded: Promise<T> | undefined;",
    "  return () => (loaded ??= load().catch((error: unknown) => ((loaded = undefined), Promise.reject(error))));",
    "};",
    "",
    "export const routes: AppRoute[] = [",
    ...table.routes.map(
      (route) =>
        `  { id: ${str(route.id)}, pattern: ${str(at(route.pattern))}, page: ${Boolean(route.page)}, layouts: [${route.layouts
          .map((l) => serverOf(l, true))
          .join(", ")}]${
          route.page && route.layouts.length
            ? `, keys: ${str(
                route.layouts.map((l) => {
                  const folder = posix.dirname(l.page ?? l.server ?? "");
                  return folder === "." ? "/" : "/" + folder;
                }),
              )}`
            : ""
        }${route.server || route.inline ? `, server: ${serverOf(route, false)}` : ""} },`,
    ),
    "];",
    "",
    "type Universal = [number, { head?: unknown }];",
    "/** Universal modules per route id with their index into the route's data (for `head` exports). */",
    "export const universal: Record<string, () => Promise<Universal[]>> = {",
    ...pageRoutes
      .filter((route, index, all) => all.findIndex((r) => r.id === route.id) === index)
      .map((route) => {
        const items = route.layouts.flatMap((l, i) => (l.page ? [`[${i}, ${layoutModules.get(l.page)}] as Universal`] : []));
        items.push(`import(${str(spec(route.page!))}).then((m) => [${route.layouts.length}, m] as Universal)`);
        return `  ${str(route.id)}: once(() => Promise.all([${items.join(", ")}])),`;
      }),
    "};",
    "",
  ].join("\n");
  const routesFile = serverUsed
    ? routes.replace(
        `import type { AppRoute } from "@rivetjs/router/server";`,
        `import { ${mergeUsed ? "mergeServer, " : ""}serverExports, type AppRoute } from "@rivetjs/router/server";`,
      )
    : routes;

  // --- entry.server.tsx: render one request inside the precomputed route data.
  const entry = [
    HEADER,
    ...(search ? [`import { signal } from "@rivetjs/reactivity";`] : []),
    `import { Provider } from "@rivetjs/runtime/server";`,
    ...(derived
      ? [`import { _rData${single ? "" : ", _rListen"} } from "@rivetjs/runtime/server-derived";`]
      : [`import { createRouter } from "@rivetjs/runtime/router/server";`]),
    `import { ServerData } from "@rivetjs/router/client";`,
    ...(transitions ? [`import { Navigation, navigation } from "@rivetjs/router/navigation";`] : []),
    ...(search ? [`import { SearchParams } from "@rivetjs/router/search";`] : []),
    `import type { PageInput } from "@rivetjs/router/server";`,
    derived ? `import Root from "./app.tsx";` : `import { App } from "./app.tsx";`,
    `export { routes, universal } from "./routes.ts";`,
    "/** The page module of a URL (`createApp` loads it before a route's first render: a throwing render then fails before the response starts). */",
    `export { loadPage } from "./app.tsx";`,
    '/** URL base path the route patterns carry (`""`: root); adapters serve files and prerender under it. */',
    `export const base = ${str(base)};`,
    "// The server build bundles the handler with the app, so both share one runtime instance.",
    `export { createApp } from "@rivetjs/router/server";`,
    ...(options.document && options.prefetch
      ? [
          `import shell from ${str(fromOut(options.document))};`,
          `import { documentPrefetch } from "@rivetjs/router/prefetch";`,
          "/** Document prefetch (`rivetRouter({ prefetch })`): Speculation Rules + intent fallback in every page's head. */",
          `export const document = documentPrefetch(shell, ${str({ ...(typeof options.prefetch === "string" ? { default: options.prefetch } : {}), ...(single ? {} : { routed: true, ...(options.prefetchPaths === false ? {} : { routes: routePathRegExp(table.routes.filter((route) => !route.page || !documentFiles.has(route.page)).map((route) => at(route.pattern))) }) }), ...(options.prefetchEagerness && options.prefetchEagerness !== "moderate" ? { eagerness: options.prefetchEagerness } : {}) })});`,
        ]
      : options.document
        ? [`export { default as document } from ${str(fromOut(options.document))};`]
        : []),
    ...(kit ? ["/** Pages hold the document start until the shell rendered (component head). */", "export const headComponents = true;"] : []),
    ...(slash
      ? [
          "/** Trailing-slash policy: page requests in the other form answer 308; the static adapter lays files out for it. */",
          `export const trailingSlash = ${str(slash)};`,
        ]
      : []),
    ...(options.routeRules
      ? [
          "/** Route rules (`rivetRouter({ routeRules })`): headers + page cache per path pattern; adapter options replace them. */",
          `export const routeRules = ${JSON.stringify(options.routeRules)};`,
        ]
      : []),
    "",
    ...(derived
      ? [
          // RT-DIET: one static page route has no client router (links load documents): no document click listener, so
          // the tail names no `g` and a page of lite boundaries resumes on the lite runtime.
          ...(single
            ? []
            : [
                "/** Derived resume model: link clicks anywhere in the document are `Root`'s (its App's document click listener) —",
                " * not the links the client router leaves to the browser (`routableAnchor`: reload, download, external, another",
                " * tab, a fragment, an absolute / scheme URL): before the runtime runs, those act natively (no boot). */",
                "function Links() {",
                `  _rListen(${str(LINKS)});`,
                "  return null;",
                "}",
              ]),
          "/** Derived resume model: the route payload `Root` carries as data (`undefined` loader results listed in `n`); `_rData`: as",
          " * it is when JSON data, else its resume table (Date, Map, …), else RV2107 (`Root` demoted: the page does not resume). */",
          "const rootData = (input: PageInput) => {",
          "  const d: unknown[] = [],",
          "    n: number[] = [];",
          "  input.data.forEach((value, i) => (value === undefined ? ((d[i] = null), n.push(i)) : (d[i] = value)));",
          "  // `x`: a copy — the handler's shared empty `byURL` is frozen, and a frozen array sends the tail's whole JSON.stringify",
          "  // off V8's fast path (3-4x slower at 1000 rows).",
          "  return _rData({ d, ...(n.length ? { n } : {}), ...(input.error ? { e: input.error } : {}), ...(input.action ? { a: input.action } : {}), ...(input.byURL ? { x: [...input.byURL] } : {}), ...(input.deps ? { k: input.deps } : {}) });",
          "};",
          "",
        ]
      : []),
    "/** Page factory for one request; the app reads the handler's loader results through ServerData. */",
    "export function page(input: PageInput) {",
    "  return () => (",
    `    <Provider token={ServerData} value={{ data: input.data, url: input.url, head: input.head, ...(input.error ? { error: input.error } : {}), ...(input.action ? { action: input.action } : {}), ...(input.locale ? { locale: input.locale } : {})${useNest ? ", ...(input.byURL ? { byURL: input.byURL } : {}), ...(input.deps ? { deps: input.deps } : {})" : ""}${kit ? ", ...(input.headSink ? { headSink: input.headSink } : {})" : ""} }}>`,
    ...wrap(
      [
        ...(search
          ? [
              [
                "{/* useSearchParams(): the request's; resumed regions revive to the browser's signal. */}",
                "<Provider token={SearchParams} value={signal(input.url.searchParams)}>",
              ] as const,
            ]
          : []),
        ...(transitions
          ? [
              [
                "{/* Resumed regions reading useNavigation() revive to the browser's navigation signal. */}",
                "<Provider token={Navigation} value={navigation}>",
              ] as const,
            ]
          : []),
      ],
      derived
        ? single
          ? "<Root s={rootData(input)} />"
          : "<>\n        <Links />\n        <Root s={rootData(input)} />\n      </>"
        : "<App router={createRouter(input.url)} />",
      "      ",
    ),
    "    </Provider>",
    "  );",
    "}",
    "",
  ].join("\n");

  // --- entry.client.tsx (CSR): mount the app with the browser router.
  const client = [
    HEADER,
    `/// <reference types="vite/client" />`,
    `import { mount, type DOMValue } from "@rivetjs/runtime/dom";`,
    `import { catchError } from "@rivetjs/reactivity";`,
    `import { createRouter } from "@rivetjs/runtime/router/dom";`,
    `import { App, _devError } from "./app.tsx";`,
    "",
    `const container = document.getElementById("app") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "app" }));`,
    "// Dev: render errors no ErrorBoundary handles reach Vite's error overlay (then propagate as before).",
    "const guarded = (view: () => DOMValue) =>",
    "  import.meta.hot",
    "    ? () =>",
    "        catchError(view, (error) => {",
    "          _devError(error);",
    "          throw error;",
    "        })!",
    "    : view;",
    "// One router per mount: a prop value that is a call runs again on every read of the prop.",
    "const app = (View: typeof App) => () => {",
    "  const router = createRouter();",
    "  return <View router={router} />;",
    "};",
    "let dispose = mount(guarded(app(App)), container);",
    "// Dev: components hot-replace in place (state kept); other app.tsx updates re-mount the app.",
    "if (import.meta.hot)",
    `  import.meta.hot.accept("./app.tsx", (next) => {`,
    "    if (!next) return;",
    "    dispose();",
    '    const Next = (next as unknown as typeof import("./app.tsx")).App;',
    "    dispose = mount(guarded(app(Next)), container);",
    "  });",
    "",
  ].join("\n");

  // --- dev-mount.tsx (server/static dev): client-renders the app over the server HTML, from the
  // route data the page embeds (or fetched), then takes hot updates. Client-rendered dev pages load it
  // directly (it mounts at once); resumed ones through entry.dev.tsx, on their first hot update.
  const devMount = [
    HEADER,
    `/// <reference types="vite/client" />`,
    `import { mount, Provider } from "@rivetjs/runtime/dom";`,
    `import { catchError } from "@rivetjs/reactivity";`,
    `import { createRouter } from "@rivetjs/runtime/router/dom";`,
    `import { ServerData, dataURL, decodeData, type ServerRoutePayload } from "@rivetjs/router/client";`,
    `import * as app from "./app.tsx";`,
    "",
    "let container: Element | null = null;",
    "let dispose = () => {};",
    "let current = app;",
    'type Body = { data?: unknown[]; head?: ServerRoutePayload["head"]; error?: ServerRoutePayload["error"]; action?: ServerRoutePayload["action"]; deps?: ServerRoutePayload["deps"]; redirect?: string };',
    "/** Client-render the app into `into` (the page's `[data-rivet-dev]` container), replacing its content. */",
    "export async function start(into: Element, module: typeof app = current): Promise<void> {",
    "  container = into;",
    "  current = module;",
    "  const url = new URL(location.href);",
    "  // A client-rendered dev page embeds its route data; resumed pages and hot re-mounts fetch it.",
    "  let text: string;",
    `  const embedded = document.getElementById("rivet-dev-data");`,
    "  if (embedded) {",
    "    text = embedded.textContent!;",
    "    embedded.remove();",
    `  } else text = await (await fetch(dataURL(url), { headers: { accept: "application/json" } })).text();`,
    "  const body = (await decodeData(text)) as Body;",
    "  if (body.redirect !== undefined) return location.assign(body.redirect);",
    "  const server: ServerRoutePayload = { data: body.data ?? [], url, ...(body.head ? { head: body.head } : {}), ...(body.error ? { error: body.error } : {}), ...(body.action ? { action: body.action } : {}), ...(body.deps ? { deps: body.deps } : {}) };",
    "  // Lazy pages render synchronously once their module is in.",
    "  await module.loadPage(url);",
    "  dispose();",
    `  into.textContent = "";`,
    "  // Render errors no ErrorBoundary handles reach Vite's error overlay (then propagate as before).",
    "  // One router per mount: a prop value that is a call runs again on every read of the prop.",
    "  const view = () => {",
    "    const router = createRouter();",
    "    return <Provider token={ServerData} value={server}><module.App router={router} /></Provider>;",
    "  };",
    "  dispose = mount(() => catchError(view, (error) => {",
    "    module._devError(error);",
    "    throw error;",
    "  })!, into);",
    "  // Route stylesheets linked by the server (no flash) give way to Vite's injected <style>s.",
    `  for (const link of document.querySelectorAll('link[rel="stylesheet"][href$="direct"]')) link.remove();`,
    "}",
    "/** Load the current page's modules without rendering (a resumed page then gets their hot updates). */",
    "export const preload = (): Promise<unknown> | undefined => app.loadPage(new URL(location.href));",
    "// Once mounted: components hot-replace in place (state kept); other updates reaching app.tsx re-mount",
    "// the app. Server-only edits (loaders) refetch the route data and re-mount.",
    '// A client-rendered dev page (`data-rivet-dev=""`) mounts now.',
    `const page = document.querySelector('[data-rivet-dev=""]');`,
    "if (page) await start(page);",
    "if (import.meta.hot) {",
    `  import.meta.hot.accept("./app.tsx", (next) => next && container && start(container, next as unknown as typeof app));`,
    `  import.meta.hot.on("rivet:data", () => container && start(container));`,
    "}",
    "",
  ].join("\n");

  // --- entry.dev.tsx (server/static dev, resumed pages: `data-rivet-dev="resume"`): the page resumes
  // like production; this client-renders it (dev-mount.tsx) on its first hot update.
  const dev = [
    HEADER,
    `/// <reference types="vite/client" />`,
    `const container = document.querySelector('[data-rivet-dev="resume"]');`,
    `const mounter = () => import("./dev-mount.tsx");`,
    "// Dev a11y checks audit the server markup at load (the runtime that also starts them loads later).",
    `void import("@rivetjs/runtime/dev/a11y").then((module) => module.start());`,
    "if (container && import.meta.hot) {",
    "  const hot = import.meta.hot;",
    "  let resumed = true;",
    ...DEV_BENIGN("const benign"),
    ...DEV_DESCRIBE("const describe"),
    `  const send = (error: unknown, suffix = "") => {`,
    `    const report = describe(error);`,
    `    if (benign(report.message)) return;`,
    `    hot.send("rivet:client-error", { message: report.message + suffix, stack: report.stack });`,
    `  };`,
    "  // Resume errors (missing chunk, changed HTML, a handler or binding throwing) reach the overlay; the",
    "  // page does not reload (the loader's fallback), so the overlay stays.",
    `  document.addEventListener("rivet:resume-error", (event) => {`,
    "    const detail = (event as CustomEvent).detail as { symbol?: string; error?: unknown } | unknown;",
    `    const error = detail && typeof detail === "object" && "error" in detail ? detail.error : detail;`,
    `    send(error, detail && typeof detail === "object" && "symbol" in detail ? " (" + String(detail.symbol) + ")" : "");`,
    "    event.preventDefault();",
    "  });",
    "  // Uncaught errors of what the browser creates (a route rendered by the resumed router) too.",
    `  const uncaught = (event: ErrorEvent | PromiseRejectionEvent) => resumed && send("error" in event ? (event.error ?? event) : event.reason);`,
    `  addEventListener("error", uncaught);`,
    `  addEventListener("unhandledrejection", uncaught);`,
    "  // The page's modules load at idle (no component runs): edits to them then reach this page.",
    `  const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn) : setTimeout(fn, 200));`,
    "  idle(() => void mounter().then((module) => module.preload()));",
    "  // `rivet:devtools-inspect` stops resuming (disposes the resume runtime) and client-renders the app; from then on",
    "  // components hot-replace in place.",
    "  const fallback = async () => {",
    "    if (!resumed) return;",
    "    resumed = false;",
    `    document.dispatchEvent(new CustomEvent("rivet:dev-client-render", { detail: { phase: "start" } }));`,
    `    const runtime = document.querySelector<HTMLScriptElement>('script[type="rivet/boundaries"]')?.dataset.rt;`,
    "    // The loader's instance: an absolute URL (Vite adds `?import` to a relative one, a second instance).",
    "    if (runtime) ((await import(/* @vite-ignore */ new URL(runtime, location.href).href)).default as { dispose?(): void }).dispose?.();",
    "    await (await mounter()).start(container);",
    `    document.dispatchEvent(new CustomEvent("rivet:dev-client-render", { detail: { phase: "done" } }));`,
    "  };",
    "  // DevTools asks for the same switch when its inspection tabs need live components (`rivet:devtools-inspect`).",
    `  document.addEventListener("rivet:devtools-inspect", () => void fallback());`,
    `  hot.on("vite:beforeUpdate", (payload) => {`,
    "    // Adopted boundaries are not hot-replaced: a code update reloads a page that is still resumed.",
    `    if (resumed && payload.updates.some((update) => update.type === "js-update" && !/\\.css(?:$|\\?)/.test(update.path))) location.reload();`,
    "  });",
    "  // Server-only edits: a fresh server render (resumed again).",
    `  hot.on("rivet:data", () => resumed && location.reload());`,
    "}",
    "export {};",
    "",
  ].join("\n");

  // --- routes.d.ts: typed ids, params and hrefs.
  const ids = [...new Set(table.routes.map((r) => r.id))];
  const paramsOf = (id: string) => {
    const entries = table.routes.filter((r) => r.id === id);
    const all = new Set(entries.flatMap((r) => r.params));
    const required = [...all].filter((p) => entries.every((r) => r.params.includes(p)));
    return all.size ? "{ " + [...all].map((p) => `${p}${required.includes(p) ? "" : "?"}: string`).join("; ") + " }" : "{}";
  };
  // Page URL shapes: params and splats become `${string}` (`RoutePath`, `<Link to>`).
  const literal = (text: string) => text.replace(/[\\`]|\$\{/g, (c) => "\\" + c);
  // Static segments as authors write them (patterns are URL-encoded).
  const pathOf = (pattern: string) =>
    "`" +
    pattern
      .split("/")
      .map((part) => (/^[:*]/.test(part) ? "${string}" : literal(decodeURIComponent(part))))
      .join("/") +
    "`";
  const paths = [...new Set(pageRoutes.map((r) => pathOf(r.pattern)))];
  // Loader data per route id: the route module's `load(…)` export (in-file or sibling), found by tag.
  const typeOf = (module: RouteModule, wrap: (inline: string) => string, sibling: (server: string) => string): string | undefined => {
    const parts = [
      ...(module.inline && module.page ? [wrap(`typeof import(${str(spec(module.page))})`)] : []),
      ...(module.server ? [sibling(`typeof import(${str(spec(module.server))})`)] : []),
    ];
    return parts.length ? parts.join(" & ") : undefined;
  };
  const first = new Map<string, (typeof table.routes)[number]>();
  for (const r of table.routes) if (!first.has(r.id)) first.set(r.id, r);
  const firstOf = (id: string) => first.get(id)!;
  const data = ids.flatMap((id) => {
    const type = typeOf(
      firstOf(id),
      (m) => `ModuleData<${m}>`,
      (m) => `ModuleData<${m}>`,
    );
    return type ? [`    ${str(id)}: ${type};`] : [];
  });
  // Form actions per route id (the page's own module: layouts have none).
  const actions = ids.flatMap((id) => {
    const type = typeOf(
      firstOf(id),
      (m) => `ModuleActions<${m}>`,
      (m) => `ModuleActions<${m}>`,
    );
    return type ? [`    ${str(id)}: ${type};`] : [];
  });
  // Layouts by id (file path without extension). Params: the root layout stays mounted and gets
  // none; nested layouts get the page's params (required when every page under them has it).
  const layoutIds = new Map<string, RouteModule>();
  for (const route of pageRoutes) for (const layout of route.layouts) if (layout.page) layoutIds.set(layout.page.replace(/\.[jt]sx$/, ""), layout);
  const layoutParams = [...layoutIds].map(([id, module]) => {
    if (module.page === rootLayout) return `    ${str(id)}: {};`;
    const entries = pageRoutes.filter((r) => r.layouts.some((l) => l.page === module.page));
    const all = new Set(entries.flatMap((r) => r.params));
    const required = (p: string) => entries.every((r) => r.params.includes(p));
    return `    ${str(id)}: ${all.size ? "{ " + [...all].map((p) => `${p}${required(p) ? "" : "?"}: string`).join("; ") + " }" : "{}"};`;
  });
  const layoutData = [...layoutIds].flatMap(([id, module]) => {
    const type = typeOf(
      module,
      (m) => `ModuleData<${m}>`,
      (m) => `ModuleData<${m}>`,
    );
    return type ? [`    ${str(id)}: ${type};`] : [];
  });
  const lines = [...data, ...actions, ...layoutData].join("\n");
  const helpers = ["ModuleData", "ModuleActions"].filter((name) => lines.includes(name + "<"));
  const types = [
    HEADER,
    ...(helpers.length ? [`import type { ${helpers.join(", ")} } from "@rivetjs/router";`] : []),
    'declare module "@rivetjs/router" {',
    "  interface RouteParams {",
    ...ids.map((id) => `    ${str(id)}: ${paramsOf(id)};`),
    "  }",
    "  interface RouteRegistry {",
    `    path: ${paths.length ? paths.join(" | ") : "never"};`,
    "  }",
    ...(data.length ? ["  interface RouteData {", ...data, "  }"] : []),
    ...(actions.length ? ["  interface RouteActions {", ...actions, "  }"] : []),
    ...(layoutParams.length ? ["  interface LayoutParams {", ...layoutParams, "  }"] : []),
    ...(layoutData.length ? ["  interface LayoutData {", ...layoutData, "  }"] : []),
    "}",
    "export {};",
    "",
  ].join("\n");

  // Grid: a single page root stretches both ways; the sizes cover block, flex and grid content areas.
  const fillFile: Record<string, string> = anyFill
    ? {
        "fill.css":
          "/* Generated by @rivetjs/router. Do not edit. */\n[data-rivet-fill] {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  grid-template-rows: minmax(0, 1fr);\n  flex: 1 1 0;\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n}\n",
      }
    : {};
  // CSR pages mount in the browser: nothing resumes.
  const resumeModules =
    mode === "csr" ? [] : [posix.join(outDir, "app.tsx"), ...[...pages.keys(), ...layouts.keys(), ...specials.keys()].map((f) => posix.join(routesDir, f))];
  return {
    files:
      mode === "csr"
        ? { "app.tsx": app, ...fillFile, "entry.client.tsx": client, "routes.d.ts": types }
        : {
            "app.tsx": app,
            ...fillFile,
            "routes.ts": routesFile,
            "entry.server.tsx": entry,
            "entry.dev.tsx": dev,
            "dev-mount.tsx": devMount,
            "routes.d.ts": types,
          },
    resumeModules,
  };
}
