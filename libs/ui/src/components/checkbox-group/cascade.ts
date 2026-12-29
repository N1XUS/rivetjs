import { clientEffect } from "@rivetjs/runtime/dom";

/** How much later each box starts than the one above it, in milliseconds. */
const STEP = 30;
/** Boxes further down start together with the eighth, so that a long list is done as soon as a short one. */
const MOST = 8;

/**
 * Lets the marks go from the top down when the app changes several boxes at once, as "select all" does. One
 * box alone does not wait.
 */
export function markCascade(group: () => HTMLElement | null, value: () => readonly string[]): void {
  let before: ReadonlySet<string> | undefined;
  clientEffect(
    () => {
      const now = new Set(value());
      const last = before;
      before = now;
      const element = group();
      if (!last || !element) return;
      const boxes = [...element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
      const changed = boxes.filter((box) => last.has(box.value) !== now.has(box.value));
      if (!changed.length) return;
      for (const box of boxes) {
        const place = changed.length > 1 ? changed.indexOf(box) + 1 : 0;
        const label = box.closest("label");
        if (place) label?.style.setProperty("--mark-wait", `${Math.min(place, MOST) * STEP}ms`);
        else label?.style.removeProperty("--mark-wait");
      }
    },
    { when: "interaction" },
  );
}
