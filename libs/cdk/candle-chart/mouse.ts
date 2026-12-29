import type { PlotBox } from "./plot-box.ts";
import type { CandleReader } from "./reader.ts";
import type { ChartView } from "./view.ts";

/** What a mouse without a pressed button acts on. */
interface MouseContext {
  /** The box that listens to the mouse. */
  plot: HTMLElement;
  /** Turns events into places in the plot. */
  box: PlotBox;
  /** Is moved and zoomed by the wheel. */
  view: ChartView;
  /** Reads the candle under the pointer. */
  reader: CandleReader;
  /** Whether a button is pressed or a finger is down. */
  isPressed: () => boolean;
}

/** A mouse over the plot, and its wheel. */
export interface PlotMouse {
  /** Reads under the pointer, or stops when it leaves. */
  hover(event: PointerEvent): void;
  /** Lets go of the listeners. */
  destroy(): void;
}

/** Lets a mouse read by moving. The wheel pans to the side, and zooms with Ctrl or a pinch on a trackpad. */
export function attachMouse({ plot, box, view, reader, isPressed }: MouseContext): PlotMouse {
  /** Reads under the pointer, or stops when it leaves. */
  const hover = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || isPressed()) return;
    const point = box.pointOf(event);
    const isInWidth = point.x >= 0 && point.x < view.plotWidth();
    const isInHeight = point.y >= 0 && point.y < view.height;
    const isInside = event.type !== "pointerleave" && isInWidth && isInHeight;
    if (isInside || reader.point) reader.read(isInside ? point : null);
  };
  /** Zooms or pans. Up and down belongs to the page. */
  const wheel = (event: WheelEvent): void => {
    const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!event.ctrlKey && !isSideways) return;
    event.preventDefault();
    if (!event.ctrlKey) return view.scrollTo(view.right.at + event.deltaX / view.pixels());
    const { x } = box.pointOf(event);
    const at = view.right.at - (view.plotWidth() - x) / view.pixels();
    view.zoomAround(view.pixels() * Math.exp(-event.deltaY * 0.012), at, x);
  };
  plot.addEventListener("pointermove", hover);
  plot.addEventListener("pointerleave", hover);
  plot.addEventListener("wheel", wheel, { passive: false });
  const mouse: PlotMouse = {
    hover,
    destroy() {
      plot.removeEventListener("pointermove", hover);
      plot.removeEventListener("pointerleave", hover);
      plot.removeEventListener("wheel", wheel);
    },
  };
  return mouse;
}
