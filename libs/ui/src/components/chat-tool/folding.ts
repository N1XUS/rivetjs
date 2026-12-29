import { moveFocus } from "@rivetjs/cdk/gestures";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import type { ChatToolState } from "./context.ts";

/** The props that decide whether a call is open. */
export interface FoldingProps {
  /** Open or folded: a value, an accessor or a two-way Signal. */
  isExpanded?: Given<boolean>;
  /** Whether it starts open when the component holds it. @default open while it asks */
  defaultExpanded?: boolean;
  /** Opens the call when it asks and folds it with the answer. @default true */
  isAutoFolding?: boolean;
  /** Called when the call opens or folds, by a press or by itself. */
  onExpandedChange?: (isExpanded: boolean) => void;
}

/** Holds whether a call is open, and opens or folds it when its state changes. */
export function createFolding(
  props: FoldingProps,
  state: () => ChatToolState,
  root: () => HTMLElement | undefined,
) {
  const own = signal(untrack(() => props.defaultExpanded ?? state() === "requires-action"));
  // A signal, not a variable: a page from the server knows what it showed.
  const seen = signal(untrack(state));
  const hasAsked = signal(untrack(state) === "requires-action");

  /** Whether the call is open now, wherever that is held. */
  const isExpanded = (): boolean => readGiven(props.isExpanded) ?? own();

  /** Opens or folds the call and tells the app about it. */
  const setExpanded = (next: boolean): void => {
    storeGiven(props.isExpanded, own, next);
    props.onExpandedChange?.(next);
  };

  return {
    isExpanded,
    setExpanded,

    /** Whether there was a question. Its buttons then stay and fold away by CSS. */
    hasAsked,

    /** Follows a change of the state: opens for a question, folds with the answer. */
    follow(): void {
      const next = state();
      const before = untrack(seen);
      if (next === before) return;
      untrack(() => {
        seen.set(next);
        root()?.setAttribute("data-live", "");
        const asks = next === "requires-action";
        if (asks) hasAsked.set(true);
        else keepFocus(root());
        const isAboutQuestion = asks || before === "requires-action";
        if (props.isAutoFolding === false || !isAboutQuestion) return;
        if (isExpanded() !== asks) setExpanded(asks);
      });
    },
  };
}

/** The buttons go away with the answer: the focus of the pressed one moves to the line. */
const keepFocus = (root: HTMLElement | undefined): void => {
  const buttons = root?.querySelector("[data-slot=chat-tool-approval]");
  if (!buttons?.contains(document.activeElement)) return;
  moveFocus(root!.querySelector<HTMLElement>("[data-slot=chat-tool-trigger]"));
};
