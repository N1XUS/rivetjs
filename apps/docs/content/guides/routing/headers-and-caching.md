---
title: Headers and caching
description: Set response headers from routes, control Cache-Control for pages and data, and know which headers Rivet sends by default.
template: guide
related: [guides/routing/endpoints, guides/security/csp, guides/deploy/node]
---

Every response carries HTTP headers: how long it may be cached, which scripts may run, which cookies to store. Rivet sets safe defaults. After reading this page you can add your own headers from a route, change caching, and know what the defaults are.

## Set headers for a route

Export a `headers(…)` call from a page or layout file. Return an object (or any `HeadersInit`). Like other server exports, it runs only on the server:

```tsx title="src/routes/pricing.tsx"
import { headers } from "@rivetjs/router";
export const responseHeaders = headers(() => ({
  "cache-control": "public, max-age=300",
}));

export default function Pricing() {
  return <h1>Pricing</h1>;
}
```

`headers(…)` gets the request event, so it can depend on the URL or on `locals`:

```tsx title="src/routes/_layout.tsx"
import type { RequestEvent } from "@rivetjs/router";
import { headers } from "@rivetjs/router";

export const responseHeaders = headers(({ locals }: RequestEvent) =>
  locals.user ? { "cache-control": "private, no-store" } : undefined);
```

The `headers(…)` exports of all layouts and the page run after the guards, outermost first. If two set the same header, the inner one wins. They apply to the HTML page, to the data the browser fetches on client navigation, to action responses and to [endpoints](./endpoints.md).

## Set a header from a loader or action

`setHeader(name, value)` on the event sets one header. Use it when the value comes from the data you load:

```tsx title="src/routes/posts/[slug].tsx"
import { notFound, type RequestEvent, load } from "@rivetjs/router";
import { db } from "../../db.server.ts";

export const loader = load(async ({ params, setHeader }: RequestEvent<"posts/[slug]">) => {
  const post = await db.posts.find(params.slug);
  if (!post) throw notFound();
  setHeader("last-modified", post.updatedAt.toUTCString());
  return post;
});
```

`setHeader` replaces a value set earlier. `appendHeader(name, value)` adds one next to it, like `Headers.append`: a second `Link`, another `Vary` entry, or a `Set-Cookie` line you already serialized (for example one a backend sent you). Every appended `Set-Cookie` goes out as its own header line, on the Node adapter and the fetch adapters alike, and makes the response `Cache-Control: private`.

```ts
appendHeader("link", "</fonts/inter.woff2>; rel=preload; as=font; crossorigin");
appendHeader("set-cookie", backendCookie); // as received, not re-encoded
```

## Defaults for pages and data

| Response | `Cache-Control` default |
| --- | --- |
| HTML page | `no-cache` (caches must check with the server before reuse) |
| Route data for client navigation | `private, no-store` |
| Endpoint | Whatever your `Response` sets |

Your own `cache-control`, from `headers(…)` or `setHeader`, replaces the default.

A response that sets or deletes a cookie with `event.cookies` is always `private`: Rivet adds `private` and removes `public` and `s-maxage`, and keeps the rest (for example `max-age=60`). A shared cache would otherwise send that cookie to every visitor.

:::warning
Do not mark a page `public` if it shows anything per visitor (a name, a cart, a CSRF-sensitive form). A shared cache would show one person's page to the next. When in doubt, keep the default.
:::

## Security headers

**Content Security Policy.** HTML pages get a strict policy by default: only scripts that carry the response's random nonce may run. A `content-security-policy` header from your `headers(…)` export replaces it. See [Content Security Policy](/guides/security/csp.md) before you change it.

**Node server headers.** The Node adapter (`start` / `serve` from `@rivetjs/router/node`) adds `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` to every response (`null` for one of them in the `headers` option removes it; a route that sets the header itself keeps its value). Add your own with the `headers` option:

```js title="serve.js"
import { closeOnSignals, start } from "@rivetjs/router/node";

const serving = await start({
  dist: "dist",
  headers: { "strict-transport-security": "max-age=31536000; includeSubDomains" },
});
closeOnSignals(serving);
```

These headers are added to every response, also to files and errors. Names compare without letter case: a `headers` entry replaces the default of the same name, and a response that sets the header itself (an endpoint, the route data) keeps its own value. A header is never sent twice.

## Route rules and page caching

`routeRules` in `rivetRouter()` set headers and caching by URL pattern, without touching the route files. Most pages of a blog or a docs site are the same for every visitor: a rule renders such a page once and serves the stored copy until it expires.

```ts title="vite.config.ts"
import { defineConfig } from "vite";
import { rivetRouter } from "@rivetjs/router/vite";

export default defineConfig({
  plugins: [
    rivetRouter({
      routeRules: {
        "/**": { headers: { "x-frame-options": "DENY" } },
        "/blog/**": { swr: 60 },
        "/about": { isr: true },
        "/search": { cache: { maxAge: 30, query: ["q"] } },
        "/account/**": { cache: false },
      },
    }),
  ],
});
```

Patterns match the URL path below the [base path](../../reference/config.md): `/about` is one path (with or without a trailing slash), `*` is one segment (`/blog/*`), and a trailing `/**` is the path and everything below it. Every rule that matches applies, the less specific first: `headers` merge by name, and the most specific `cache` wins (`cache: false` turns it off again).

| Rule | Meaning |
| --- | --- |
| `headers` | Headers set on every response of the path: pages, data, endpoints, `304`s. |
| `cache: { maxAge }` | Store rendered pages for `maxAge` seconds. Then the next request renders again. |
| `cache: { maxAge, swr }` | After `maxAge`, serve the stored page for `swr` more seconds (`true`: without limit) while one render in the background replaces it. |
| `swr: n` | Short for `cache: { maxAge: n, swr: true }`. |
| `isr: n` / `isr: true` | Same as `swr: n`; `isr: true` keeps the page until you call `revalidate()`. Needs a fixed origin (see Host below). CDNs are told `s-maxage=0, must-revalidate`. |
| `cdn: { maxAge, swr }` | What CDNs are told (`s-maxage`, `stale-while-revalidate`), instead of the cache's own times. |
| `cache.tags` | Names to drop pages by, with `revalidate({ tag })`. |
| `cache.varies` | Request headers that get their own copy, for example `["accept-language"]`; sent as `Vary`. Not `cookie` or `authorization`. |
| `cache.query` | `true` (default): one copy per query string. `false`: ignore the query. A list: only those parameters count. |
| `cache.cookies` | `true`: serve the stored page to requests with cookies too. The page then renders without the visitor's cookies. |

What the cache stores and serves:

- **Pages only.** `GET` and `HEAD` requests for HTML pages that answer `200`. Route data for client navigation, actions, endpoints and other methods are never stored.
- **Not personal pages.** Requests with `Authorization` always skip the cache. Requests with `Cookie` skip it unless the rule sets `cookies: true`. Responses that set a cookie, or whose `cache-control` says `private` or `no-store`, are not stored. Admission checks use the final response headers after the body is consumed, including headers a custom streamed `Response` changes while producing its body.
- **No server code on a hit.** A stored page is sent without running guards, loaders or `headers(…)`. Cache only pages that are the same for everyone.
- **Error pages are not stored.** A page that answers anything but `200`, or that rendered an error fallback (a part of it failed and `onError` was called), is sent to that visitor only.
- **Headers.** Responses get `ETag`, `Last-Modified`, `Age` and `x-rivet-cache: HIT`, `MISS` or `STALE`. `Cache-Control` becomes `public, max-age=0, s-maxage=<maxAge>, stale-while-revalidate=<swr>`: browsers check back and get a `304` when the page did not change, and CDNs (Vercel, Netlify, Cloudflare) cache it as the rule says. `isr` rules tell CDNs `s-maxage=0, must-revalidate` unless the rule has `cdn`.
- **Vary.** A response whose `Vary` names other request headers (the i18n guard sends `Vary: cookie, accept-language`) is stored once per value of those headers, and the stored page answers with the same `Vary`. A page that varies by `cookie` or `authorization` is stored only when the rule lists `varies` (for example `["accept-language"]`); without it every visitor gets a fresh render.
- **Buffering on a miss.** Rivet reads a page to the end before sharing it. If the render fails during buffering, the miss answers `500`. A page that exceeds the buffering limit streams privately with `Cache-Control: private, no-store`. Streaming starts immediately when `Content-Length` exceeds the limit, or when the incoming bytes cross it. An error after streaming starts ends the stream.
- **Background refresh.** A successful refresh that forbids sharing retires the old page. An oversized refresh also retires it. A transient render failure keeps the old page within its stale window and delays the next retry.
- **Visitor-chosen keys** are stored on their second request: a new query string, a new value of a header the page varies by (`Accept-Language`, …), and, without a fixed origin (`routeCache: { origin }` / `start({ origin })`), any `Host`. Random query strings, header values or forged hosts cannot push real pages out.
- **One render per matching representation.** Requests that arrive while a page renders wait for that render. If its response introduces a new `Vary` header, a waiting request with different header values gets its own render. If the stream is still open when it exceeds the buffer limit, waiting requests render separately. If the final chunk crosses the limit and closes the stream, matching anonymous requests can share that completed render after Rivet checks the final headers. The page stays out of the cache.
- **Memory.** Set `routeCache: { maxBytes, maxEntries }` to limit stored pages, including compressed copies. The defaults are 32 MiB and 5,000 entries. Page bodies being considered for storage share a separate budget of `maxBytes`. One page may use at most a quarter of each budget. Rendering, network queues and temporary copies can consume additional memory.
- **Encoded paths.** Rules match the decoded path, as routes do (`/%61dmin` is `/admin`). A path spelled with needless escapes is rendered every time and never stored.
- **Dev** applies `headers` only, so your edits show up.

The Node adapter sends a stored page before it builds a request object, like a static file, compressed once per page.

### Drop stored pages

Call `revalidate` after the data changed, for example in the action that publishes a post:

```ts title="src/routes/admin/posts/[id].tsx"
import { revalidate } from "@rivetjs/router/route-cache";
import { db } from "../../../db.server.ts";
import { actions } from "@rivetjs/router";

export const forms = actions({
  async publish({ params }) {
    const post = await db.posts.publish(params.id);
    revalidate({ path: `/blog/${post.slug}` });
    revalidate({ tag: "blog-index" });
  },
});
```

`path` takes a path with or without the base path; `/blog/**` drops everything below `/blog`. A render that started before the call does not store its page. The store lives in the server's memory. With the Node adapter's [`workers`](../deploy/node.md#use-every-core), each worker has its own store and `revalidate()` reaches all of them. Other servers and CDNs keep their copy until it expires. `revalidate()` cannot purge a CDN, which is why `isr` pages tell CDNs to check back every time.

If a background refresh answers `404` or `410`, a redirect (`3xx`), or sets a cookie, the stored page is dropped. If it fails (`5xx`, a thrown error), visitors keep getting the stored page and the next refresh waits longer each time (1 s, 2 s, 4 s … up to 5 minutes).

### Cookies, sessions and `cookies: true`

:::warning
A stored page is sent to everyone. With `cookies: true`, requests that carry cookies get the stored page, and the page renders **without** the request's `Cookie` and `Authorization` headers, so a loader that reads the session sees no session. Never use `cookies: true` on pages that show anything about the signed-in visitor (their name, cart, account links): those parts would be missing, or, if you read the session through untracked application state, one visitor's page could be stored for everyone.
:::

Use it for pages where cookies are only consent or analytics cookies. Pages that depend on the session belong under `cache: false`. A page that answers `Vary: cookie` (the i18n guard does when a locale cookie can choose the language) is never stored under `cookies: true`, even with `varies`; visitors with cookies then get a render of their own request.

The render that fills the cache also leaves out what identifies the visitor behind a proxy or CDN: the client address and the `Forwarded`, `X-Forwarded-*`, `X-Real-IP`, `True-Client-IP`, `CF-*` and `Fastly-Client-IP` headers (unless the rule lists one in `varies`, like `["cf-ipcountry"]`). A loader on a cached page sees none of them.

Reading request-specific `event.platform` facts also prevents the page from being stored: for example the raw Node `req` / `res`, a platform request context, or a custom per-request field. This includes reads made while the response body streams. Deployment-wide `event.platform.env` bindings remain available without disabling the cache. Keep personal pages under `cache: false` and send `private, no-store` for their responses.

### Host and origin

Pages are stored per origin. Without a fixed origin the origin comes from the request's `Host` header (or trusted forwarded headers), which a client can choose: a forged `Host` renders and, on its second request, stores a copy of its own, which other hosts never get. Every page is then stored on its second request. Set the public origin when you can: `start({ origin })` / the fetch adapter's `origin`, or `createApp({ routeCache: { origin } })`. Then requests for other hosts skip the cache. `isr` rules require it.

### Content Security Policy of stored pages

A stored page is sent to many visitors, so it cannot carry one visitor's nonce. When you keep the default policy (or pass `csp: { trustedTypes, directives }`), Rivet stores the page without nonces and sends a policy that lists the SHA-256 hashes of the scripts that carried the render's nonce — the ones Rivet and your `head` wrote — plus `'self'` and the origins of nonce'd script files. Markup that ended up in the page some other way (HTML from your content, a raw HTML prop) is never added, so an injected script stays blocked on a stored page as on a fresh one.

The stored policy has no `'strict-dynamic'` (Chromium and Firefox do not pass a hash's trust on to `import()`, which the resume loader uses): scripts that a third-party script inserts at run time need their origin in `csp.directives`. `'self'` also lets a same-origin `<script src>` in the markup run on a stored page, which the nonce policy of a fresh render would block: keep user content free of script tags.

A page is not stored when its nonce appears anywhere else in the HTML, or when its policy trusts the nonce but cannot be converted (a `csp` function, a policy a route set itself): one nonce would be shared by every visitor. The server logs a warning once per path for the first case.

### Override on the server

`start()` from `@rivetjs/router/node`, the fetch adapter's `create()` and `createApp()` take `routeRules` too; they replace the rules from `vite.config.ts`. There the rules may be built at run time.

```js title="serve.js"
import { closeOnSignals, start } from "@rivetjs/router/node";

const serving = await start({ dist: "dist", routeRules: { "/**": { swr: Number(process.env.PAGE_TTL ?? 60) } } });
closeOnSignals(serving);
```

For parts of a page instead of whole pages, see the render cache option `renderCache` of `createApp()` and `start()`: it takes `createRenderCache()` from `@rivetjs/runtime/server-cache`, and components wrapped in `cached()` then render once across requests.

## Incremental lists

A page that shows a long list from a database changes only a few rows between requests. With incremental lists the server renders again only the rows whose fields changed and writes the others from the bytes it rendered for them last time. The page is the same, byte for byte, as without the cache.

Two switches: the build proves which lists qualify, and the server keeps the cache.

```ts title="vite.config.ts"
import { rivetRouter } from "@rivetjs/router/vite";

rivetRouter({ resume: { incr: true } });
```

```js title="serve.js"
import { closeOnSignals, start } from "@rivetjs/router/node";
import { createIncrCache } from "@rivetjs/runtime/server-incr";

closeOnSignals(await start({ dist: "dist", incr: createIncrCache() }));
```

A list qualifies when its rows show only fields of their item: native elements whose text and attributes read `row().field` (also `row().a.b`, `row()?.a`), the row's index, and signals the row creates with a literal value (`const open = signal(false)`, changed only by event handlers). The key function reads item fields (`by={(r) => r.id}`). Components, `<Show>` / nested `<For>` and other calls in a row keep the list on the ordinary path. Rows match by position, then by key (moved, inserted and removed rows keep their bytes when the rows do not read their index). Items must be plain objects.

- A row is reused only for exactly the field values it was rendered for, so a list never shows another request's data. `incrPartition: (request) => tenantOf(request)` also keeps lists of different tenants apart.
- `createIncrCache({ maxBytes, maxLists })` (defaults 32 MiB and 1,000 lists) bounds the memory; least recently used lists go first. `cache.stats()` counts reused and rendered rows.
- `createIncrCache({ verify: true })` renders every row anyway and logs a row whose stored bytes differ from a fresh render. Use it in tests or staging.

The saving depends on how many rows change. Measure your own workload with and without the cache.

## Partial prerendering: shell cache

A page that greets the signed-in visitor cannot be stored whole, but most of it (the layout, the article, the footer) is the same for everyone. The `shell` rule stores that part, the **shell**, and renders only the personal parts, the **holes**, per request. The holes are [deferred loaders](./loading-data.md#deferred-loaders) shown through `<Async fallback>`:

```ts title="vite.config.ts"
import { rivetRouter } from "@rivetjs/router/vite";

rivetRouter({
  routeRules: {
    "/articles/**": { shell: { maxAge: 3600, tags: ["articles"] } },
  },
});
```

```tsx title="src/routes/_layout.tsx"
import { load, type LayoutProps } from "@rivetjs/router";
import { Async } from "@rivetjs/runtime/dom";
import { sessions } from "../sessions.server.ts";

// The hole: reads the visitor's cookie, so it is a deferred loader.
export const loader = load(async ({ cookies }) => sessions.user(cookies.get("sid")), { defer: true });

export default function Layout({ data, children }: LayoutProps<typeof loader>) {
  return (
    <>
      <header>
        <a href="/">Home</a>
        <Async load={() => data()} fallback={() => <span>…</span>}>
          {(user) => (user ? <a href="/account">{user.name}</a> : <a href="/login">Sign in</a>)}
        </Async>
      </header>
      {children}
    </>
  );
}
```

The page's normal loader (the article) reads only its params, so its data belongs to the shell. What a request to a shell route does:

1. **First requests:** the page renders as usual and streams to the visitor. The server records what the normal loaders and the render read from the request. When they read nothing that differs per visitor, it stores the document up to where the first hole starts, plus the normal loaders' data.
2. **Later requests:** guards and `headers(…)` run first (a guard that redirects still redirects). Then the server sends the stored shell at once with the request's own CSP nonce and streams the holes behind it. The normal loaders do not run. The visitor sees the page about as fast as a stored page, and the deferred loaders still see their own cookies.
3. **Check:** every 64th request of a shell renders the page in full and compares it with the stored shell, bytes and resume state. If they differ (a clock, a random number or module state in the shell), the page sends no holes, reloads itself once and gets a fresh render; the route stops storing shells and the server logs a warning.

What a hit costs depends on the holes:

- **Holes only** (`x-rivet-cache: SHELL-HIT`): the shell does not render at all. The server keeps each hole's code from the first render and runs only that, with the visitor's deferred data. The saving depends on how much work belongs to the shell and its loaders.
- **Shell replay** (`x-rivet-cache: SHELL-HIT-REPLAY`): the shell renders again with the stored data, but its bytes are only compared with the stored ones (nothing is sent twice) and its resume state is not encoded again. The saving is the shell's loaders and that state. A page whose shell loaders are cheap (data already in memory) gains mainly time to first byte, not CPU. The 64th-request check is a replay too.


### Which holes skip the shell

The compiler checks each `<Async>` and marks the ones a hit may run on their own. A route gets the "holes only" path when every hole on the page is marked; otherwise all of its hits replay the shell. Nothing is ever served wrong either way: the replay is the slower path, not a different page.

A hole is marked when all of this holds:

- It is an `<Async>` from `@rivetjs/runtime` with a `fallback`, no `{...spread}` props, and its children are one render function (`{(user) => …}`). `<Suspense>` holes always replay.
- Its `load`, `children` and `error` use only data from outside: props (such as `data`), module-level values and imports, and `const`s set to plain data (literals, objects, arrays, property reads). A `let`, a function or class declared in the component, or a `const` that holds a call result (a signal, a memo) keeps the hole on replay. Anything declared inside the render function is fine.
- The component that contains it creates no reactive state around it (`signal`, `computed`, `createStore`). Put shell state such as a counter in its own component, and state of the hole inside its render function.
- It is not inside an `<ErrorBoundary>`. A hole inside another hole runs as part of the outer one.

The kept holes of every request share what the components around them provide through context, as it was on the first render. Reading a provided signal is fine. A hole that writes one during the server render (`count.set(…)` on a signal a parent passes down with `<Provider>`, for example to register itself) would let the next visitor see that write, so the server watches those signals: when the first render's holes or a later request's holes change one, the route's hits replay the shell from then on. Until the first render has finished, hits of such a route replay too. In development the server logs this reason once per route.

```tsx title="src/routes/_layout.tsx"
import { signal } from "@rivetjs/reactivity";
import { Async } from "@rivetjs/runtime/dom";

// Replays: the hole's button sets `opened`, a signal of the layout.
function Replayed({ data }: { data: () => Promise<{ name: string }> }) {
  const opened = signal(false);
  return (
    <Async load={() => data()} fallback={() => <span>…</span>}>
      {(user) => <button onClick={() => opened.set(true)}>{user.name}</button>}
    </Async>
  );
}

// Holes only: the state lives inside the render function.
function HolesOnly({ data }: { data: () => Promise<{ name: string }> }) {
  return (
    <Async load={() => data()} fallback={() => <span>…</span>}>
      {(user) => {
        const opened = signal(false);
        return <button onClick={() => opened.set(true)}>{user.name}</button>;
      }}
    </Async>
  );
}
```

To see which path a route takes, read `x-rivet-cache` on a request after its shell was stored (`SHELL-MISS`): `SHELL-HIT` (holes only) or `SHELL-HIT-REPLAY` (`SHELL-STALE` / `SHELL-STALE-REPLAY` for stale shells). `moduleFacts(source, file, { holes: true })` from `@rivetjs/compiler` lists every boundary of a module with the reason it is not marked. Setting `RIVET_SHELL_HOLES=0` in the server's environment puts every route on replay.

| Option | Meaning |
| --- | --- |
| `shell: true` | Keep the shell with the rule's `cache` / `swr` times; without them until `revalidate()` (needs a fixed origin, like `isr: true`). |
| `shell: { maxAge, swr }` | Own times, in seconds. After `maxAge`, the stale shell is served while one background render (without the visitor's cookies) replaces it. |
| `shell: { tags }` | Names for `revalidate({ tag })`. `revalidate({ path })` drops shells too. |
| `shell: { query }` | `true` (default): one shell per query string. `false`: only URLs without a query string get a shell. A list: only those parameters count, and URLs with other parameters render without the store. |
| `shell: { varies }` | Request headers that get their own shell, for example `["accept-language"]`. Not `cookie` or `authorization`. |
| `shell: false` | Turn it off below a broader rule. |

What may be in a shell:

- **Inputs:** the path and its params, the query string (or the listed parameters), the `varies` headers, the locale and direction a guard put in `locals`. Anything else read by a normal loader (a cookie, another header, other `locals`, the client address, the raw `request`, a `RequestEvent` member Rivet does not know) means the shell is not stored. Reflection over personal `locals` (a property descriptor or their prototype) counts as a read too. So does a render read of another query parameter (`useSearchParams()`), a loader that sets a cookie, and an answer other than `200`. After three such renders in a row the route stops trying until `revalidate()` or a restart.
- **Holes stream:** a hole must sit inside an `<Async fallback>`. Deferred data read where the page waits for it (an `Async` without a fallback, `Suspense` + `resource`) ends the shell too early: in development that read throws, in production the shell is not stored.
- **Headers:** headers a normal loader set are stored with the shell; guards and `headers(…)` set theirs on every request. The response says `Cache-Control: private, no-cache` (the whole document is personal) and `x-rivet-cache: SHELL-HIT` / `SHELL-HIT-REPLAY`, `SHELL-STALE` / `SHELL-STALE-REPLAY` or `SHELL-MISS`.
- **Holes come late:** the status line and `<head>` are out before a hole renders. A hole's deferred loader cannot set headers or cookies (`setHeader`, `cookies.set` throw), and an error in it shows the boundary's `error` view instead of changing the status. A `redirect()` from a deferred loader moves the browser with a script at the end of the document. Head components inside a hole behave as in any streamed part: `<HeadLink>`, `<Script>` and styles render in place with the request's nonce, `<Title>` and `<Meta>` are ignored with a warning. Put titles and meta tags in the shell (a normal loader, a `head` export).
- **CSP:** the shell is stored without nonces and every response gets its own, so the nonce policy keeps `'strict-dynamic'` (unlike stored whole pages).
- **Not stored:** requests without a nonce when the shell has one (and the reverse), `HEAD` requests, and client navigation data (`?_rivet=data`).
- **Resumed pages:** a hole's content resumes from the value the hit streamed.
- **Build:** put at least one `shell` rule in `rivetRouter({ routeRules })`. Only then does the server bundle include the shell cache; a server's own `routeRules` option can change shell rules, but `createApp` throws a `TypeError` for a `shell` rule when the build has none.
- **Memory:** shells share the route rules' store (`routeCache: { maxBytes, maxEntries }`); a new key is stored on its second request, like whole pages. A shell that keeps its holes' code is charged about 1 kB per hole plus its resume numbering on top of its bytes.
- **Dev** never stores shells. It renders every shell route as a probe and answers `x-rivet-cache: SHELL-BYPASS <reason>` with the first read that would keep the shell from being stored, and logs it once per route. It also logs `H-holes off: …` once for a route whose hole writes a signal provided around it.

## Early hints

A page whose loaders wait on a database sends nothing while they run. With early hints the server tells the browser which files the page will need before that, in a `103 Early Hints` response, and the browser starts loading them while the server still works:

```js title="serve.js"
import { closeOnSignals, start } from "@rivetjs/router/node";

const serving = await start({ dist: "dist", earlyHints: true });
closeOnSignals(serving);
```

- **What is hinted.** The page's linked stylesheets from the build, and the build font preloads its head had on the last render of that route. With `earlyHints: { runtime: true }` also the resume runtime the route's pages boot: a build with lists ships a smaller runtime for pages that render none, and each route hints the one its last render used (none when its page needs no runtime). And `links` adds your own `Link` values (`"<https://api.example.com>; rel=preconnect"`). Preconnects and other links in a page's head are not hinted: they may come from one visitor's data, and the hints go to every visitor of the route. Put the origins every page connects to in `links`. Only build files below `/assets/` are preloaded: their names change with their content, so the browser can reuse the early copy. A file the browser must revalidate (from `public/`) would load twice, so it is left out.
- **When it is sent.** For page `GET` and `HEAD` requests, before guards and loaders run. Data requests, actions and endpoints get none. A page served from the [page cache](#route-rules-and-page-caching) carries its stored `Link` header but gets no `103`, because nothing renders: early hints help uncached pages.
- **The `Link` header.** Every page response also carries the same `Link` header. Cloudflare and Fastly turn it into a `103` for later requests, which is how the fetch adapter's `create({ earlyHints })` gets hints out.
- **HTTP/2 only.** Browsers act on `103` over HTTP/2 or HTTP/3. Node serves HTTP/1.1, so the hints reach the browser through a proxy or CDN that forwards them (nginx `early_hints`, Cloudflare, Fastly).
- **When it helps.** Only when the server is slow to answer. When the page answers at once there is no gain: the `103` arrives together with the page.

Default off. `createApp({ earlyHints })` takes the same option for custom servers.

## Static files

The Node adapter serves the built files in `dist/client` before it asks the router:

| Path | `Cache-Control` |
| --- | --- |
| `/assets/…` (file names contain a content hash) | `public, max-age=31536000, immutable` |
| Other files | `no-cache`, with an `ETag` so the browser can revalidate cheaply |

Files are compressed with zstd, Brotli or gzip when the browser accepts it; hashed files are compressed once at the best quality and the copy is written next to the file. Change which paths count as hashed with the `immutable` option.

::api{symbol="@rivetjs/router/node#start"}

## Compression dictionaries

Pages of one site repeat most of their markup: the header, the navigation, the footer, the same components. Chrome and Edge (130 and later) can keep a *compression dictionary* of a site, and then download later pages as the difference against it ([Compression Dictionary Transport](https://www.rfc-editor.org/rfc/rfc9842)). The Node adapter does this for you:

1. An HTML page tells the browser where the dictionary is (`Link: </_rivet/dict/….dict>; rel="compression-dictionary"`). The browser downloads it when it is idle.
2. The dictionary file has a content-hashed name and is fresh for a year (`Use-As-Dictionary: match="/*"`). Browsers keep a dictionary only while it is fresh.
3. Later requests under the dictionary's path say which dictionary the browser has (`Available-Dictionary`). The server answers `Content-Encoding: dcz`: zstd with the dictionary. That covers documents, the data of client navigations and any other text answer, but not the hashed files in `/assets/` (they keep their precompressed copies).

Where the dictionaries come from:

- **Static builds.** `prerenderBuild` builds one dictionary for the whole site from up to 12 pages of each route group (the first path segment) and their `_data.json` files, at most 128 KB.
- **Server-rendered apps.** Name a few pages that stand for the site; the server renders them once when it starts:

```ts
import { start } from "@rivetjs/router/node";

await start({ dictionary: { samples: ["/", "/docs/intro", "/blog/first-post"] } });
```


- **Browsers.** Chromium-based browsers. Safari and Firefox do not send `Available-Dictionary` and get zstd, Brotli or gzip as before.
- **Caches.** Answers under a dictionary's path carry `Vary: Accept-Encoding, Available-Dictionary`, so a shared cache never hands a `dcz` answer to a browser without the dictionary.
- **Hosts.** Only the Node adapter answers with dictionaries. Static hosts and edge workers cannot pick a file by the `Available-Dictionary` header, so the Vercel, Netlify and Cloudflare builds write no dictionary, and a plain static host ignores the dictionary file.
- **Off.** `start({ dictionary: false })`, or `prerenderBuild({ dictionary: false })` to write none.

## Cookies

Cookies are headers too, but use `event.cookies.set()`: `setHeader("set-cookie", …)` and `setHeaders` throw a `TypeError`, since they would replace the cookies already set. `cookies.set()` handles encoding, adds several cookies correctly and applies safe defaults. A cookie that is already serialized (passed through from another server) goes in with `appendHeader("set-cookie", value)`, as it is. See [cookies in guards](./guards.md#cookies).

## Static sites

A static site has no server to set headers per request. The build writes HTML files, and your host decides the headers. Each prerendered page contains a `<meta>` Content Security Policy that allows exactly its own inline scripts. Set caching rules in your host's configuration; see [static hosts](/guides/deploy/static-hosts.md).

## Common mistakes

- **Setting headers in the page component.** The component renders HTML; it has no access to the response. Use `headers(…)` or `setHeader` in the server code.
- **Expecting `headers(…)` on a guard redirect.** A guard that stops the request answers before the `headers(…)` exports run.
- **Long caching for HTML.** Pages link to hashed asset files. A cached old page can point to files that a new deploy removed. Keep HTML on `no-cache` or short `max-age`. Route rules keep browsers on `max-age=0` for this reason; a server restart (a deploy) starts with an empty store.
- **Caching a personal page with a route rule.** A stored page skips guards and loaders. Put pages that differ per visitor under `cache: false`, or keep them out of the pattern.
- **Reading the session in a shell loader.** On a `shell` route, only deferred loaders may read cookies or the session. A normal loader that does keeps the shell from being stored (dev says which read in `x-rivet-cache: SHELL-BYPASS`).

## See also

- [Endpoints](./endpoints.md)
- [Content Security Policy](/guides/security/csp.md)
- [Deploy to Node](/guides/deploy/node.md)
