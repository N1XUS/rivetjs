/** A place in the plot, in pixels from its upper left corner. */
export interface PointInPlot {
  /** Pixels from the left edge. */
  x: number;
  /** Pixels from the upper edge. */
  y: number;
}

/** Where the plot is on screen, measured once and kept until the page moves. */
export interface PlotBox {
  /** Turns the place of an event into a place in the plot. */
  pointOf(event: MouseEvent): PointInPlot;
  /** Measures again with the next event. */
  forget(): void;
  /** Lets go of the listeners. */
  destroy(): void;
}

/** Watches scrolling and the window, after which the plot is somewhere else. */
export function createPlotBox(plot: HTMLElement): PlotBox {
  const view = plot.ownerDocument.defaultView!;
  let box: DOMRect | undefined;
  /** Measures again with the next event. */
  const forget = (): void => {
    box = undefined;
  };
  view.addEventListener("scroll", forget, { capture: true, passive: true });
  view.addEventListener("resize", forget);
  const plotBox: PlotBox = {
    pointOf(event) {
      box ??= plot.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    },
    forget,
    destroy() {
      view.removeEventListener("scroll", forget, { capture: true });
      view.removeEventListener("resize", forget);
    },
  };
  return plotBox;
}
