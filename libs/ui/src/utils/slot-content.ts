import type { Content } from "@rivetjs/runtime/jsx-runtime";

import { renderChildren } from "./live.tsx";

/**
 * What the app draws in a part, or our drawing. A function of the app gets `state`, and our drawing as
 * `defaultChildren`, so that it can add to it.
 */
export const slotContent = <State>(state: State, children: unknown, defaultChildren: () => Content): Content =>
  children === undefined || children === null ? defaultChildren() : renderChildren(children, { ...state, defaultChildren });
