import type { HoldMenuOptions } from "./types.ts";

/** The layer is rendered this long after the finger landed: a tap or the start of a scroll renders nothing. */
const RENDER_AFTER = 90;

/** Asks the host for the layer, and says when it can take it away. */
export interface LayerRequest {
  /** Tells the host when the need has changed, at once. */
  need: (isNeeded: boolean) => void;
  /** Asks for the layer when the finger still rests after a moment. */
  needSoon: () => void;
  /** Takes back a request that has not been made yet. */
  destroy: () => void;
}

/** Turns presses, openings and closings into single calls of `onRender`. */
export function createLayerRequest(options: HoldMenuOptions): LayerRequest {
  let isNeeded = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Passes a change on, and drops a request that was on its way. */
  const need = (next: boolean): void => {
    clearTimeout(timer);
    if (next === isNeeded) return;
    isNeeded = next;
    options.onRender?.(next);
  };
  const request: LayerRequest = {
    need,
    needSoon: () => {
      timer = setTimeout(() => need(true), RENDER_AFTER);
    },
    destroy: () => clearTimeout(timer),
  };
  return request;
}
