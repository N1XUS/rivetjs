import { reducesMotion } from "../gestures/index.tsx";
import { swapText } from "../text-transition/index.tsx";
import type { PromoParts } from "./parts.ts";
import type { PromoCodeOptions, PromoNoteKind } from "./types.ts";

const SHAKE = [0, -7, 6, -4, 3, -1, 0];

/** Writes what the pill says: the reason under the field, and the line for screen readers. */
export function createWords(root: HTMLElement, parts: PromoParts, options: PromoCodeOptions) {
  return {
    /** Speaks a text to screen readers through the live region. */
    announce(text: string): void {
      const { status } = parts;
      if (status && status.textContent !== text) status.textContent = text;
    },

    /** Shows a reason under the field and marks a refused code as invalid. */
    setNote(kind: PromoNoteKind, reason: string): void {
      root.dataset.note = kind;
      if (kind === "refused") parts.input?.setAttribute("aria-invalid", "true");
      else parts.input?.removeAttribute("aria-invalid");
      if (parts.note) swapText(parts.note, reason, { animation: "status" });
      options.onNote?.(kind, reason);
    },

    /** Takes the reason away again, for example when somebody types on. */
    clearNote(): void {
      const hadNote = root.dataset.note !== undefined;
      delete root.dataset.note;
      parts.input?.removeAttribute("aria-invalid");
      if (parts.note) swapText(parts.note, "", { animation: "status" });
      if (hadNote) options.onNote?.(null, "");
    },

    /** Shakes the field, so that a refusal is seen at once. */
    shake(): void {
      if (reducesMotion()) return;
      const frames = SHAKE.map((x) => ({ translate: `${x}px` })) as Keyframe[];
      parts.input?.animate?.(frames, { duration: 340, easing: "ease-out" });
    },
  };
}
