// Small tools of the panels: a shadow of its own, and styles that are given back.

import type { Box } from "./types.ts";

/**
 * A panel that is cut to a part of itself has no shadow: it is cut off with the rest. While it moves, a box behind it carries the same
 * shadow and is stretched to the part that is seen. It goes before `outer`.
 */
export function shadowOf(panel: HTMLElement, outer: HTMLElement): HTMLElement {
  const { boxShadow, borderRadius, zIndex } = getComputedStyle(panel);
  const layer = panel.ownerDocument.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("data-panel-shadow", "");
  Object.assign(layer.style, { position: "absolute", pointerEvents: "none", transformOrigin: "0 0", boxShadow, borderRadius, zIndex });
  outer.before(layer);
  return layer;
}

/** Gives a layer a place and a size. */
export function put(layer: HTMLElement, { left, top, width, height }: Box): void {
  Object.assign(layer.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
}

export interface Borrowed {
  /** Remembers what `element` says itself about these styles, the first time. */
  take(element: HTMLElement, names: readonly string[]): void;
  /** Everything as it was. */
  giveBack(): void;
}

export function borrowStyles(): Borrowed {
  const kept = new Map<HTMLElement, Map<string, string>>();
  return {
    take(element, names) {
      let own = kept.get(element);
      if (!own) kept.set(element, (own = new Map()));
      for (const name of names) if (!own.has(name)) own.set(name, element.style.getPropertyValue(name));
    },
    giveBack() {
      for (const [element, own] of kept)
        for (const [name, value] of own) {
          if (value) element.style.setProperty(name, value);
          else element.style.removeProperty(name);
        }
      kept.clear();
    },
  };
}

/** Numbers of a critically damped spring by its pace: about `5 / pace` seconds until it looks finished. */
export const paced = (pace: number): { stiffness: number; damping: number } => ({ stiffness: pace * pace, damping: 2 * pace });

/** 0 before `start`, 1 after `length` more. */
export const ramp = (value: number, start: number, length: number): number => Math.min(1, Math.max(0, (value - start) / length));

/** Pixels of the window for one pixel of the styles of `element`: not 1 under a CSS `zoom`. */
export const scaleOf = (element: HTMLElement): number => {
  const { width } = element.getBoundingClientRect();
  return Math.abs(width - element.offsetWidth) > 1 && width && element.offsetWidth ? width / element.offsetWidth : 1;
};

/** A rectangle of the window in pixels of the styles. */
export const inStyles = ({ left, top, width, height }: Box, scale: number): Box =>
  scale === 1 ? { left, top, width, height } : { left: left / scale, top: top / scale, width: width / scale, height: height / scale };

export const px = (value: number): string => `${value.toFixed(2)}px`;

/** Without a size (`display: none`, a document without layout) nobody sees a motion: it is over at once, and nothing waits for it. */
export const isDrawn = (element: HTMLElement): boolean => typeof element.animate === "function" && element.offsetWidth > 0;
