import type { DeliveryParts } from "./parts.ts";

/** Speaks to screen readers through the live region. Only the last text counts, and it is made when it is spoken. */
export function createStatus(parts: DeliveryParts) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    /** Speaks a text once nothing else was to be said for `wait` ms. */
    speak(text: () => string, wait: number): void {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const status = parts.get("status");
        const words = text();
        if (status && status.textContent !== words) status.textContent = words;
      }, wait);
    },
    /** Forgets a text that has not been spoken yet. */
    destroy: (): void => clearTimeout(timer),
  };
}
