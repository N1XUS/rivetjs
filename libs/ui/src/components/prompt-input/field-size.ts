import { autosizeTextArea } from "@rivetjs/cdk/chat";

import type { PromptInputLayout } from "./context.ts";

/** More than this many lines, and the text of a compact composer has wrapped. */
const WRAPPED = 1.5;
/** Height of a line in pixels, when the browser does not say it. */
const LINE_HEIGHT = 24;

/** Opens a compact composer (`data-expanded`) once its text wraps or has a new line, and closes it when the text is gone. */
export function syncCompactExpanded(textarea: HTMLTextAreaElement): void {
  const root = textarea.closest("[data-slot=prompt-input]");
  // Already open and not empty: nothing can change, so no layout is read on every key.
  if (textarea.value && root?.hasAttribute("data-expanded")) return;
  if (textarea.value.includes("\n") || isWrapped(textarea)) root?.setAttribute("data-expanded", "true");
  else if (!textarea.value) root?.removeAttribute("data-expanded");
}

/** Tells whether the text takes more than one line. */
function isWrapped(textarea: HTMLTextAreaElement): boolean {
  const line = parseFloat(getComputedStyle(textarea).lineHeight) || LINE_HEIGHT;
  return textarea.scrollHeight > line * WRAPPED + 1;
}

/** Puts a field back to one row after it was emptied by a value and not by a hand: then it gets no `input` event. */
export function shrinkField(field: HTMLTextAreaElement, layout: PromptInputLayout): void {
  if (field.dataset.autosize !== "false") autosizeTextArea(field);
  if (layout === "compact") syncCompactExpanded(field);
}
