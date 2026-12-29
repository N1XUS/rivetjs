import { deletePromptToken, promptTokenStep } from "@rivetjs/cdk/chat";

import type { TokenEditing } from "./editing.ts";
import type { TokenHighlight } from "./highlight.ts";
import type { TokenStore } from "./store.ts";

/** What the keys of a token field work with. */
interface KeySources {
  /** The segments and what is selected. */
  store: TokenStore;
  /** The option that Enter would pick. */
  highlight: TokenHighlight;
  /** The ways between the field and the segments. */
  editing: TokenEditing;
}

/** Handles a key of the token field. `true` when it is done with. */
type KeyHandler = (el: HTMLTextAreaElement, event: KeyboardEvent) => boolean;

/** Creates the keys of a token field: first those of the open suggestions, then those that treat a token as one letter. */
export function createKeys({ store, highlight, editing }: KeySources): KeyHandler {
  /** Handles the keys of the open suggestions. */
  const onListKey = (event: KeyboardEvent): boolean => {
    if (!store.isOpen()) return false;
    const { key } = event;
    if ((key === "ArrowDown" || key === "ArrowUp") && !event.altKey) {
      event.preventDefault();
      highlight.move(key === "ArrowDown" ? 1 : -1);
      return true;
    }
    if (key === "Enter" && !event.shiftKey) {
      const option = highlight.current();
      if (!option) return false;
      event.preventDefault();
      option.click();
      return true;
    }
    if (key !== "Escape") return false;
    event.preventDefault();
    event.stopPropagation();
    store.dismissed.set(store.match()!.start);
    return true;
  };

  /** Deletes a whole token next to the caret. */
  const removeToken: KeyHandler = (el, event) => {
    const direction = event.key === "Backspace" ? "backward" : "forward";
    const edit = deletePromptToken(store.state.value(), el.selectionEnd ?? 0, direction);
    if (!edit) return false;
    event.preventDefault();
    editing.apply(edit, el);
    return true;
  };

  /** Moves the caret over a whole token. */
  const stepOverToken: KeyHandler = (el, event) => {
    const isRtl = getComputedStyle(el).direction === "rtl";
    const direction = (event.key === "ArrowLeft") !== isRtl ? "backward" : "forward";
    const target = promptTokenStep(store.state.value(), el.selectionEnd ?? 0, direction);
    if (target === null) return false;
    event.preventDefault();
    el.setSelectionRange(target, target);
    editing.readCaret(el);
    return true;
  };

  /** Handles the keys that treat a token as one letter. */
  const onTextKey: KeyHandler = (el, event) => {
    if (el.selectionStart !== el.selectionEnd) return false;
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    const { key } = event;
    if (key === "Backspace" || key === "Delete") return removeToken(el, event);
    const isStep = key === "ArrowLeft" || key === "ArrowRight";
    return isStep && !event.shiftKey && stepOverToken(el, event);
  };

  return (el, event) => {
    editing.hold(el);
    // IME composition owns every key (Enter commits, arrows pick candidates, Backspace edits the composition).
    if (event.isComposing || event.keyCode === 229) return false;
    return onListKey(event) || onTextKey(el, event);
  };
}
