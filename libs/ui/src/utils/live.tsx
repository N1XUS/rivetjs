// Rivet-only helper (no HeroUI counterpart). Apache-2.0 port tree (© 2025 NextUI Inc. for the ported files).
// Live props (docs/design/specs/2026-10-07-live-props-design.md): the compiler passes a prop whose value reads state as
// an own getter (`{ get variant() { return v(); } }`); a static prop is a data property. cdk parts keep live getters live
// (P5); ui parts that derive a cdk prop (`class` from `variant` / `size`, context values) build a render-prop function /
// getter only when a prop they derive from is live (`hasLiveProp`), so the static path passes plain data and the cdk part
// takes its static (copy) path. Forward a live prop as a member expression (`value={local.value}`): a getter.
// A `.tsx` module (server-rewritten, unlike `.ts`): the accessor `accessorIfLive` returns is a compiler-captured resumable
// symbol (a returned function over `props` / `key`), so a cdk handler or binding closing over it serializes on resume. Generic helpers are `function` declarations (`<T,>` arrows would parse as JSX).
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { splitProps } from "@rivetjs/runtime/props";
import { isSlot } from "@rivetjs/runtime/slot";

/** `true` when any of `keys` is an own getter of `props` (a live prop). Proxied spread props (`{...cond()}`) report data
 *  descriptors and count as static (snapshot, as before live props). */
export const hasLiveProp = (props: object, keys: readonly PropertyKey[]): boolean => {
  for (let i = 0; i < keys.length; i++) if (Object.getOwnPropertyDescriptor(props, keys[i]!)?.get !== undefined) return true;
  return false;
};

/** `splitProps(props, keys)` typed for interface props (runtime `splitProps` wants an index signature): `[picked, rest]`,
 *  both forwarding live getters unread. */
export function splitLive<T extends object, const K extends readonly (keyof T)[]>(props: T, keys: K): [Pick<T, K[number]>, Omit<T, K[number]>] {
  return splitProps(props as Record<string, unknown>, keys as never) as never;
}

/** A live prop as an accessor for the ui part's own logic (`controllable`, state factories that take `MaybeAccessor`):
 *  `() => props[key]` when the prop is live, the value otherwise (static / server path unchanged). cdk parts take live
 *  getters directly (P5): forward `prop={local.prop}` there instead. */
export function accessorIfLive<T extends object, K extends keyof T>(props: T, key: K): T[K] | (() => T[K]) {
  if (Object.getOwnPropertyDescriptor(props, key)?.get === undefined) return props[key];
  return () => props[key];
}

/** Resolves a cdk class value for the render-prop values (`string` as is, a render-prop function called). */
// @rivet-class-join renderClass(0) liveClass(1)
export function renderClass(c: string | ((values: never) => string), values: unknown): string {
  return typeof c === "function" ? c(values as never) : c;
}

/** The `class` for a cdk part. Live (`isLive`, from `hasLiveProp`): a function of the part's state that works `classOf` out anew each
 *  time. Else the class worked out once, so that the static path stays plain data.
 *
 *  Not for a part without handlers that shows state of a cdk component around it (a slide of a carousel): the build keeps such a
 *  part awake only when it sees a function at its call site. Write `isLive ? (values) => renderClass(…) : classOf()` there. */
export function liveClass<V = never>(isLive: boolean, classOf: () => string | ((values: V) => string)): string | ((values: V) => string) {
  if (!isLive) return classOf();
  // Written out, not through `renderClass`: most pages then ship this one helper only.
  return (values: V) => {
    const c = classOf();
    return typeof c === "function" ? c(values) : c;
  };
}

/** A render-function child (a function that is not a compiler slot) as an accessor that calls it with `values`; other children
 *  as they are. For content a component renders, e.g. a `Provider` child: a component reads its children once, untracked, so
 *  an eager `children(values)` there read the signals of the function body once (`<ListBox.Item>{() => label()}</ListBox.Item>`
 *  kept the first label, UI-BREADCRUMB 2026-10-29). The accessor is bound reactively: it re-runs when a signal its body reads changes. */
export function renderChildren<V>(children: unknown, values: V): Content {
  return typeof children === "function" && !isSlot(children) ? () => (children as (v: V) => Content)(values) : (children as Content);
}
