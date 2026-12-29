import {
  applyPromptTextEdit,
  insertPromptToken,
  normalizePromptTokens,
  promptTokenText,
} from "@rivetjs/cdk/chat";
import { setControlledValue } from "@rivetjs/cdk/interactions";

import { mirrorOf } from "./caret-box.ts";
import { createEditing } from "./editing.ts";
import { createHighlight } from "./highlight.ts";
import { createKeys } from "./keys.ts";
import { createTokenStore } from "./store.ts";
import type { PromptInputTokensOptions, PromptInputTokensState, TokenFieldHandlers } from "./types.ts";

/**
 * Token state for `PromptInputTokenInput`, `PromptInputTokens` and `PromptInputTokenSuggestions`. Call it in the component body and
 * pass the result as `tokens`.
 */
export function usePromptInputTokens(options: PromptInputTokensOptions = {}): PromptInputTokensState {
  const store = createTokenStore(options);
  const { activeId, anchor, closed, focused, selection, state } = store;
  const highlight = createHighlight(store);
  const editing = createEditing(store, highlight.settle);

  const field: TokenFieldHandlers = {
    focus(el) {
      focused.set(true);
      editing.readCaret(el);
    },
    blur: () => focused.set(false),
    input(el) {
      const caret = el.selectionEnd ?? el.value.length;
      editing.apply(applyPromptTextEdit(state.value(), el.value, caret), el);
    },
    keyDown: createKeys({ store, highlight, editing }),
    caret: editing.readCaret,
    scroll(el) {
      const mirror = mirrorOf(el);
      if (mirror) {
        mirror.scrollTop = el.scrollTop;
        mirror.scrollLeft = el.scrollLeft;
      }
      highlight.measure();
    },
    activate: (id) => activeId.set(id),
  };
  const tokens: PromptInputTokensState = {
    value: () => state.value(),
    setValue(value) {
      const next = normalizePromptTokens(value);
      const text = promptTokenText(next);
      setControlledValue(state, next);
      selection.set([text.length, text.length]);
      if (store.input && store.input.value !== text) store.input.value = text;
    },
    text: () => promptTokenText(state.value()),
    inputRef: () => store.input,
    anchor: () => (store.isOpen() ? anchor() : null),
    query: () => store.match()?.query ?? "",
    trigger: () => store.match()?.trigger ?? null,
    isOpen: store.isOpen,
    insertToken(text, { appendSpace, value } = {}) {
      const active = store.match();
      if (!active) return;
      const [, caret] = selection();
      const token = { text, value };
      const edit = insertPromptToken(state.value(), active, caret, token, appendSpace !== false);
      editing.apply(edit, store.input);
      store.input?.focus();
    },
    close: () => closed.set(true),
    listId: store.listId,
    activeId,
    selection: () => selection(),
    field,
  };
  return tokens;
}
