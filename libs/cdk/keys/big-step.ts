/** Page keys for the arrows that mean more (1) and less (-1). */
const PAGES = { 1: "PageUp", "-1": "PageDown" } as const;

/**
 * Names the key of an event, with Shift + arrow read as the page key that goes the same way. Every slider of the
 * library takes a big step for both. `forward` is -1 where ArrowRight means less, on a page from right to left.
 */
export function pageKey(event: KeyboardEvent, forward: 1 | -1 = 1): string {
  const { key } = event;
  if (!event.shiftKey) return key;
  if (key === "ArrowUp") return PAGES[1];
  if (key === "ArrowDown") return PAGES[-1];
  if (key === "ArrowRight") return PAGES[forward];
  if (key === "ArrowLeft") return PAGES[forward === 1 ? -1 : 1];
  return key;
}

/**
 * Gives a native slider the big step for Shift + arrow, as long as the one of its page keys. Browsers move it by a
 * single step. Call it from `onKeyDown` of the `<input type="range">`; the slider then sends its usual `input`.
 */
export function bigStep(event: KeyboardEvent): void {
  if (!event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
  const input = event.currentTarget as HTMLInputElement;
  const key = pageKey(event, getComputedStyle(input).direction === "rtl" ? -1 : 1);
  if (key === event.key) return;
  event.preventDefault();
  const before = input.value;
  const step = Number(input.step) || 1;
  const steps = Math.max(1, Math.round((Number(input.max) - Number(input.min)) / 10 / step));
  // The browser keeps the value on a step and between the ends.
  input.value = String(Number(before) + (key === PAGES[1] ? steps : -steps) * step);
  if (input.value === before) return;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
