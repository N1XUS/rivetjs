// Ported from HeroUI v3.2.6 packages/react/src/components/scroll-shadow/use-scroll-shadow.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { useResizeObserver } from "@rivetjs/cdk/observers";
import { untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";

import type { ScrollShadowVisibility } from "./scroll-shadow.tsx";

/** What the hook watches. Pass getters for values that can change: they are read again each time. */
export interface UseScrollShadowProps {
  /** The element that scrolls, `null` until it is in the page. */
  containerRef: () => HTMLElement | null | undefined;
  /** The direction in which the element scrolls. */
  orientation: "vertical" | "horizontal";
  /** How far one has to scroll until a fade shows, in px. */
  offset: number;
  /** Only `"auto"` is watched. With every other value the hook leaves the element alone. */
  visibility: ScrollShadowVisibility;
  /** Whether the hook watches at all. */
  isEnabled: boolean;
  /** Called with the edges that fade now, when that changes. */
  onVisibilityChange?: (visibility: ScrollShadowVisibility) => void;
}

/** The two ends of each direction, and the attribute for a fade at both. */
export const EDGES = {
  vertical: { start: "top", end: "bottom", both: "topBottomScroll" },
  horizontal: { start: "left", end: "right", both: "leftRightScroll" },
} as const;

/** Takes away the attributes of all fades, whoever has set them. */
export function clearScrollAttributes(element: HTMLElement): void {
  delete element.dataset["topScroll"];
  delete element.dataset["bottomScroll"];
  delete element.dataset["topBottomScroll"];
  delete element.dataset["leftScroll"];
  delete element.dataset["rightScroll"];
  delete element.dataset["leftRightScroll"];
}

/** Sets an attribute on an element that scrolls for each edge behind which there is more to see. */
export function useScrollShadow(props: UseScrollShadowProps): void {
  clientEffect(() => {
    // All of them are read first, so that a change of any starts the effect again.
    const element = props.containerRef();
    const isEnabled = props.isEnabled;
    const visibility = props.visibility;
    const orientation = props.orientation;
    const offset = props.offset;
    if (!element || !isEnabled || visibility !== "auto") return;

    return watchOverflow(element, orientation, offset, (next) => {
      const notify = untrack(() => props.onVisibilityChange);
      notify?.(next);
    });
  });
}

/** Keeps the fades up to date while the element scrolls or changes. Returns how to stop. */
function watchOverflow(
  element: HTMLElement,
  orientation: UseScrollShadowProps["orientation"],
  offset: number,
  onChange: (visibility: ScrollShadowVisibility) => void,
): () => void {
  const isVertical = orientation === "vertical";
  let hadBefore: boolean | undefined;
  let hadAfter: boolean | undefined;
  let frame = 0;

  /** Measures what is hidden on both sides. Attributes are written only for a new result, in the next frame. */
  const update = (): void => {
    // On pages from right to left the position counts down from 0.
    const position = isVertical ? element.scrollTop : Math.abs(element.scrollLeft);
    const contentSize = isVertical ? element.scrollHeight : element.scrollWidth;
    const visibleSize = isVertical ? element.clientHeight : element.clientWidth;
    const hasBefore = position > offset;
    const hasAfter = position + visibleSize + offset < contentSize - 1;
    if (hadBefore === hasBefore && hadAfter === hasAfter) return;
    hadBefore = hasBefore;
    hadAfter = hasAfter;

    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => onChange(writeFades(element, orientation, hasBefore, hasAfter)));
  };

  update();
  element.addEventListener("scroll", update, { passive: true });
  const stopResize = useResizeObserver({ ref: element, onResize: update });
  // Content that grows inside of a fixed size causes no resize and no scroll of the element.
  const contentObserver = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
  contentObserver?.observe(element, {
    attributeFilter: ["class", "style"],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });

  return () => {
    element.removeEventListener("scroll", update);
    stopResize();
    contentObserver?.disconnect();
    cancelAnimationFrame(frame);
    clearScrollAttributes(element);
  };
}

/** Writes the attributes for one result, and says which edges fade. */
function writeFades(
  element: HTMLElement,
  orientation: UseScrollShadowProps["orientation"],
  hasBefore: boolean,
  hasAfter: boolean,
): ScrollShadowVisibility {
  const { start, end, both } = EDGES[orientation];
  if (hasBefore && hasAfter) {
    element.dataset[both] = "true";
    delete element.dataset[`${start}Scroll`];
    delete element.dataset[`${end}Scroll`];
    return "both";
  }
  element.dataset[`${start}Scroll`] = String(hasBefore);
  element.dataset[`${end}Scroll`] = String(hasAfter);
  delete element.dataset[both];
  if (hasBefore) return start;
  return hasAfter ? end : "none";
}
