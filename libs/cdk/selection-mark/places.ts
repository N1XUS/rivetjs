// Where things are: on the screen, in the px of the list, on whole pixels of the screen.
import { pressOf, scaleOf } from "./look.ts";
import type { Axis } from "./window.ts";

export const CHOSEN = '[data-selected="true"]';

/** Edges along the axis and across it. */
export interface Place {
  start: number;
  end: number;
  top: number;
  bottom: number;
}

export interface Places {
  /** Edges on the screen, along the axis and across it. */
  placeOf(element: HTMLElement): Place;
  /** From the screen into the list, whatever it is scaled by. */
  intoList(list: HTMLElement): (place: Place) => Place;
  /** To the pixels of the screen, where the browser puts the edges of a box that stands still. */
  snapOf(list: HTMLElement): (place: Place) => Place;
}

/** `isButton`: what is measured may be a little smaller at the moment, because it is pressed. Its place at rest counts. */
export function placesAlong(axisOf: () => Axis, isButton?: boolean): Places {
  const placeOf = (element: HTMLElement): Place => {
    let { left, right, top, bottom } = element.getBoundingClientRect();
    const press = isButton ? pressOf(getComputedStyle(element)) : 1;
    if (press && press !== 1) {
      const [x, y] = [((right - left) * (1 / press - 1)) / 2, ((bottom - top) * (1 / press - 1)) / 2];
      [left, right, top, bottom] = [left - x, right + x, top - y, bottom + y];
    }
    return axisOf() === "x" ? { start: left, end: right, top, bottom } : { start: top, end: bottom, top: left, bottom: right };
  };
  const intoList = (list: HTMLElement): ((place: Place) => Place) => {
    const isX = axisOf() === "x";
    const frame = placeOf(list);
    const scale = scaleOf(list);
    const [along, across] = isX
      ? [list.scrollLeft - list.clientLeft, list.scrollTop - list.clientTop]
      : [list.scrollTop - list.clientTop, list.scrollLeft - list.clientLeft];
    return ({ start, end, top, bottom }) => ({
      start: (start - frame.start) / scale + along,
      end: (end - frame.start) / scale + along,
      top: (top - frame.top) / scale + across,
      bottom: (bottom - frame.top) / scale + across,
    });
  };
  const snapOf = (list: HTMLElement): ((place: Place) => Place) => {
    const frame = placeOf(list);
    const scale = scaleOf(list) * (list.ownerDocument.defaultView?.devicePixelRatio || 1);
    const zero = intoList(list)(frame);
    const snap = (at: number, start: number, from: number): number => {
      const edge = (start * scale) / scaleOf(list);
      return (Math.round(edge + (at - from) * scale) - edge) / scale + from;
    };
    return ({ start, end, top, bottom }) => ({
      start: snap(start, frame.start, zero.start),
      end: snap(end, frame.start, zero.start),
      top: snap(top, frame.top, zero.top),
      bottom: snap(bottom, frame.top, zero.top),
    });
  };
  return { placeOf, intoList, snapOf };
}

export const isShown = (list: HTMLElement): boolean =>
  list.offsetWidth > 0 && typeof list.animate === "function" && !list.ownerDocument.hidden && list.checkVisibility?.({ visibilityProperty: true }) !== false;

/** Calls `land` when the list changes under the mark: items come or go, a word gets longer, the page turns. */
export function watchList(list: HTMLElement, items: readonly HTMLElement[], land: () => void): { disconnect(): void } {
  if (typeof ResizeObserver !== "function") return { disconnect() {} };
  const sizes = new Map<Element, string>();
  const resize = new ResizeObserver((entries) => {
    let isNew = false;
    for (const { target, contentRect } of entries) {
      const size = `${contentRect.width.toFixed(1)} ${contentRect.height.toFixed(1)}`;
      if (sizes.has(target) && sizes.get(target) !== size) isNew = true;
      sizes.set(target, size);
    }
    if (isNew) land();
  });
  for (const target of [list, ...items]) resize.observe(target);
  const change = new MutationObserver((records) => {
    const isItem = (node: Node): boolean => node.nodeType === 1 && !(node as Element).hasAttribute("data-selection-mark");
    if (records.some((record) => [...record.addedNodes, ...record.removedNodes].some(isItem))) land();
  });
  change.observe(list, { childList: true });
  return {
    disconnect() {
      resize.disconnect();
      change.disconnect();
    },
  };
}
