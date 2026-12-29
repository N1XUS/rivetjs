import { bindRef } from "@rivetjs/runtime/dom";

/** Hands an element to two refs, ours and that of the app. Either may be missing. */
export const bindBoth = (element: Element, one: unknown, other: unknown): void => {
  bindRef(element, one as never);
  bindRef(element, other as never);
};
