import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { clamp } from "../gestures/index.tsx";
import { drawPrices, drawTags, drawTimes } from "./axes.ts";
import { createBrush } from "./brush.ts";
import { createCandlePainter } from "./candles.ts";
import { attachFingers } from "./fingers.ts";
import { createPriceScale, measureFrame, type ChartFrame } from "./frame.ts";
import { placeMarks } from "./marks.ts";
import { attachMouse } from "./mouse.ts";
import { findParts } from "./parts.ts";
import { createPlotBox } from "./plot-box.ts";
import { createPriceText } from "./price-text.ts";
import { createReader } from "./reader.ts";
import { createSeries } from "./series.ts";
import type { CandleChartController, CandleChartOptions } from "./types.ts";
import { createView } from "./view.ts";

/** Draws the candles of an app on its canvas and lets people move, zoom and read them. */
export function attachCandleChart(root: HTMLElement, options: CandleChartOptions): CandleChartController {
  const parts = findParts(root);
  const { canvas, plot } = parts;
  /** Asks for a frame when nothing was moving. */
  const wake = (): void => wakeDrawing(plot);
  const brush = createBrush(parts);
  const series = createSeries(options);
  const view = createView({ series, size: options.size ?? 1, isLine: !!options.isLine, wake });
  const prices = createPriceScale(series, view.size);
  const reader = createReader({ parts, series, view, options, wake });
  const priceText = createPriceText({ parts, series, options, brush });
  const drawCandles = createCandlePainter(brush, view);
  let wasAway = root.hasAttribute("data-away");
  let isDrawn = false;
  let isDirty = false;

  /** Draws everything, from the back to the front. */
  const paint = (frame: ChartFrame): void => {
    const { context } = brush;
    context.clearRect(0, 0, view.width, view.height);
    context.font = brush.font;
    context.textBaseline = "middle";
    context.lineWidth = 1;
    context.textAlign = "left";
    drawPrices(brush, frame, options);
    drawTimes(brush, { frame, series, right: view.right.at, options });
    drawCandles(frame);
    drawTags(brush, { frame, last: prices.last, step: series.step, options });
  };
  /** Tells when the newest candle goes off to the right, or is back. */
  const tellAway = (): void => {
    const isAway = view.right.to < series.base.length - 3 * view.fine;
    if (isAway === wasAway) return;
    wasAway = isAway;
    root.toggleAttribute("data-away", isAway);
    options.onAway?.(isAway);
  };
  /** One frame. Returns whether another one is needed. */
  const draw = (seconds: number): boolean => {
    const isMoving = view.step(seconds);
    if (!view.width || !series.base.length) return false;
    const frame = measureFrame(series, view, prices, seconds);
    // What is read comes first: the labels make room for it.
    reader.update(frame);
    paint(frame);
    placeMarks({ parts, series, view }, frame);
    tellAway();
    if (!isDrawn) root.setAttribute("data-drawn", "");
    isDrawn = true;
    return isMoving || frame.isScaling;
  };
  /** Writes what new prices change in the page: once per frame, whatever comes in. */
  const writeNews = (): void => {
    if (!isDirty) return;
    isDirty = false;
    priceText.write();
    if (!reader.point) reader.describeNewest();
  };

  const box = createPlotBox(plot);
  const fingers = attachFingers({ parts, box, view, reader, options });
  const mouse = attachMouse({ plot, box, view, reader, isPressed: fingers.isDown });
  brush.readLook();
  reader.describeNewest();
  startDrawing(plot, {
    interval: 0,
    draw(seconds) {
      writeNews();
      return draw(seconds);
    },
    resize(width, height) {
      view.width = width;
      view.height = height;
      const density = Math.min(2, plot.ownerDocument.defaultView!.devicePixelRatio || 1);
      canvas.width = width * density;
      canvas.height = height * density;
      brush.context.setTransform(density, 0, 0, density, 0, 0);
      box.forget();
      if (view.follows) view.jumpToNewest();
      // Setting the size wiped the picture.
      if (isDrawn) draw(0.016);
    },
    recheck: brush.readLook,
  });

  const controller: CandleChartController = {
    get reading() {
      return reader.candle;
    },
    visible() {
      const { right, size } = view;
      const phase = series.phase(size);
      const first = Math.floor((right.at - view.plotWidth() / view.pixels() + phase) / size);
      return series.group(size).slice(Math.max(0, first), Math.ceil((right.at + phase) / size) + 1);
    },
    press: fingers.press,
    hover: mouse.hover,
    key(event) {
      const by = { "+": 1.5, "=": 1.5, "-": 1 / 1.5, _: 1 / 1.5 }[event.key];
      if (by && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        view.zoomBy(by);
      } else if (event.key === "Escape" && reader.point) {
        event.preventDefault();
        reader.read(null);
      }
    },
    input() {
      const { size } = view;
      const wanted = Math.round(parts.input?.valueAsNumber ?? 0) || 0;
      const index = clamp(wanted, 0, series.group(size).length - 1);
      const at = index * size - series.phase(size) + size / 2;
      view.reveal(at);
      reader.describe(index);
      reader.read({ x: view.plotWidth() - (view.right.at - at) * view.pixels(), y: undefined });
    },
    blur() {
      if (!fingers.isDown()) reader.read(null);
    },
    zoom: view.zoomBy,
    now() {
      view.follows = true;
      view.goToNewest({ stiffness: 120, damping: 22 });
    },
    refresh() {
      const added = series.read();
      if (added < 0) view.follows = true;
      const size = options.size ?? 1;
      if (size !== view.size) {
        reader.point = null;
        view.resizeCandles(size);
      } else if (added && view.follows && !fingers.isBusy()) view.goToNewest();
      view.line.to = options.isLine ? 1 : 0;
      isDirty = true;
      wake();
    },
    destroy() {
      fingers.destroy();
      mouse.destroy();
      box.destroy();
      stopDrawing(plot);
      priceText.stop();
    },
  };
  return controller;
}
