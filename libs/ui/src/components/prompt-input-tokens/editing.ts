import { promptTokenText, snapPromptCaret } from "@rivetjs/cdk/chat";
import type { PromptTokenEdit } from "@rivetjs/cdk/chat";
import { setControlledValue } from "@rivetjs/cdk/interactions";

import type { TokenStore } from "./store.ts";

/** The ways between the field and the segments. */
export interface TokenEditing {
  /** Notes which field it is, and whether it has the focus. */
  hold(el: HTMLTextAreaElement): void;
  /** Reads the caret of the field. It never stands inside a token. */
  readCaret(el: HTMLTextAreaElement): void;
  /** Stores new segments and writes their text and the caret to the field. */
  apply(edit: PromptTokenEdit, el: HTMLTextAreaElement | null): void;
}

/** Creates the ways between the field and the segments. `settle` is called after every change. */
export function createEditing(store: TokenStore, settle: () => void): TokenEditing {
  const { closed, dismissed, focused, selection, state } = store;

  /** Moves the caret, and lets a new trigger open the suggestions again. */
  const select = (start: number, end: number): void => {
    selection.set([start, end]);
    if (store.match()?.start !== dismissed()) dismissed.set(-1);
    settle();
  };

  const editing: TokenEditing = {
    hold(el) {
      store.input = el;
      // A cold page may replay the first input without its focus event.
      if (el.ownerDocument.activeElement === el) focused.set(true);
    },
    readCaret(el) {
      editing.hold(el);
      // An edit is pending (its `input` event follows): the caret would not match the segments yet.
      if (el.value !== promptTokenText(state.value())) return;
      let start = el.selectionStart ?? 0;
      let end = el.selectionEnd ?? start;
      if (start === end) {
        const snapped = snapPromptCaret(state.value(), end, "nearest");
        if (snapped !== end) el.setSelectionRange(snapped, snapped);
        start = end = snapped;
      }
      const [lastStart, lastEnd] = selection();
      if (lastStart !== start || lastEnd !== end) closed.set(false);
      select(start, end);
    },
    apply({ caret, value }, el) {
      const text = promptTokenText(value);
      if (el) {
        editing.hold(el);
        if (el.value !== text) el.value = text;
        el.setSelectionRange(caret, caret);
      }
      closed.set(false);
      setControlledValue(state, value);
      select(caret, caret);
    },
  };
  return editing;
}
