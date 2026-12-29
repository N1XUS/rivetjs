// `useMediaQuery(query, defaultValue?)`: accessor of `matchMedia(query).matches`, kept current by a `change` listener.
// SSR-safe: on the server (and in the markup a resumed page keeps) it is `defaultValue` (default `false`); in the browser the
// first client effect reads the real match, then follows changes. `query` may be an accessor (re-subscribes when it changes).
import { signal } from "@rivetjs/reactivity";
import { clientEffect, clientEvent } from "@rivetjs/runtime/dom";

export function useMediaQuery(query: string | (() => string), defaultValue: boolean = false): () => boolean {
  const matches = signal(defaultValue);
  clientEffect(() => {
    if (typeof matchMedia !== "function") return;
    const wanted = typeof query === "function" ? query() : query;
    matches.set(matchMedia(wanted).matches);
    clientEvent(`media:${wanted}`, "change", (event: MediaQueryListEvent) => matches.set(event.matches));
  });
  return matches;
}
