import type { ScrubChartOptions } from "./types.ts";

/** The box the points are placed in, made by `createPlotBox`. */
export type PlotBox = ReturnType<typeof createPlotBox>;

/** Knows where the plot is on the screen. Measured once and kept until `forget`, so a move costs no layout. */
export function createPlotBox(plot: HTMLElement, options: ScrubChartOptions) {
  let box: DOMRect | undefined;

  /** Measures the plot, unless it is known where it is. */
  const measure = (): DOMRect => (box ??= plot.getBoundingClientRect());

  return {
    measure,

    /** Has the plot measured again at the next look, for example after a scroll. */
    forget(): void {
      box = undefined;
    },

    /** Tells whether a mouse is over the plot. */
    contains({ clientX, clientY }: MouseEvent): boolean {
      const { left, right, top, bottom } = measure();
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    },

    /** Finds the point that is nearest to a place on the screen, sideways. */
    nearest(clientX: number): number {
      const { left, width } = measure();
      const x = (clientX - left) / (width || 1);
      const { points } = options;
      // The first point at or after it, by halves; then the nearer one of the two around.
      let low = 0;
      let high = points.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (points[middle]!.x < x) low = middle + 1;
        else high = middle;
      }
      return low > 0 && x - points[low - 1]!.x < points[low]!.x - x ? low - 1 : low;
    },
  };
}
