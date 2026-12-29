// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { effect, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** A change of the width by less than this many pixels cannot wrap a line anew. */
const SMALLEST_WIDTH_CHANGE = 0.5;

/** The height an element wants to have, in pixels. Measured again when its content or its width changes. */
export function createMeasuredHeight(element: () => HTMLElement | undefined): Signal<number | undefined> {
  const height = signal<number | undefined>(undefined);
  effect(() => {
    const el = element();
    if (!el) return;
    /** Measures now and stores a height that is new. */
    const measure = (): void => {
      const measured = naturalHeight(el);
      if (untrack(height) !== measured) height.set(measured);
    };
    let isDisposed = false;
    // A toast that joins a list has its element before it is on the page, where it has no height yet.
    if (el.isConnected) measure();
    else queueMicrotask(() => !isDisposed && measure());
    const stopWatching = watchContent(el, measure);
    onCleanup(() => {
      isDisposed = true;
      stopWatching?.();
    });
  });
  return height;
}

/** Reads how high an element would be without a height of its own. */
function naturalHeight(element: HTMLElement): number {
  const { height } = element.style;
  element.style.height = "auto";
  const natural = element.scrollHeight;
  element.style.height = height;
  return natural;
}

/** Calls `onChange` at most once a frame while content or width of an element change. Returns what ends it. */
function watchContent(element: HTMLElement, onChange: () => void): (() => void) | undefined {
  const view = element.ownerDocument.defaultView;
  if (!view) return undefined;
  let frame = 0;
  /** Waits for the next frame, where all changes until then are measured together. */
  const schedule = (): void => {
    frame ||= view.requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };
  const mutations = new view.MutationObserver(schedule);
  mutations.observe(element, {
    attributeFilter: ["class"],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  const stopWidth = watchWidth(element, view, schedule);
  return () => {
    mutations.disconnect();
    stopWidth?.();
    view.cancelAnimationFrame(frame);
  };
}

/** Calls `onChange` when the width changes: lines wrap anew without any change in the page. */
function watchWidth(
  element: HTMLElement,
  view: Window & typeof globalThis,
  onChange: () => void,
): (() => void) | undefined {
  let lastWidth = element.getBoundingClientRect().width;
  if (typeof view.ResizeObserver !== "function") return undefined;
  const sizes = new view.ResizeObserver((entries) => {
    const width = entries[0]?.contentRect.width;
    if (width === undefined || Math.abs(width - lastWidth) < SMALLEST_WIDTH_CHANGE) return;
    lastWidth = width;
    onChange();
  });
  sizes.observe(element);
  return () => sizes.disconnect();
}
