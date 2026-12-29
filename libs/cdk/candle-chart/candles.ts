import { clamp } from "../gestures/index.tsx";
import type { Brush } from "./brush.ts";
import type { ChartFrame } from "./frame.ts";
import { BODY } from "./scale.ts";
import type { ChartView } from "./view.ts";

/** Volume bars are as high as this at most, in pixels. */
const VOLUME = 30;
/** Half of a wick, in pixels. */
const WICK = 0.75;
/** From this width on, in pixels, a candle that rose is hollow: its direction can be told without its colour. */
const HOLLOW = 5;

/** One candle in pixels, somewhere between its own shape and the one it is joined into. */
interface CandleShape {
  /** Middle of the candle, from the left. */
  x: number;
  /** Upper end of the upper wick. */
  top: number;
  /** Upper edge of the body. */
  upper: number;
  /** Lower edge of the body. */
  lower: number;
  /** Lower end of the lower wick. */
  end: number;
  /** Height of the closing price. */
  close: number;
  /** Height of its volume bar. */
  volume: number;
  /** Whether it rose or stayed. */
  isUp: boolean;
}

/** All candles of one frame, one path for each colour. */
interface CandlePaths {
  /** Bodies of candles that rose. */
  up: Path2D;
  /** Bodies of candles that fell. */
  down: Path2D;
  /** Wicks of candles that rose. */
  wickUp: Path2D;
  /** Wicks of candles that fell. */
  wickDown: Path2D;
  /** Volume bars of candles that rose. */
  volumeUp: Path2D;
  /** Volume bars of candles that fell. */
  volumeDown: Path2D;
  /** The line through all closing prices. */
  closes: Path2D;
}

/** Finds the value between two others. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Puts wicks and body of one candle into the paths. */
function addCandle(paths: CandlePaths, shape: CandleShape, body: number): void {
  const { end, isUp, lower, top, upper, x } = shape;
  const wick = isUp ? paths.wickUp : paths.wickDown;
  wick.rect(x - WICK, top, 2 * WICK, Math.max(0, upper - top));
  wick.rect(x - WICK, lower, 2 * WICK, Math.max(0, end - lower));
  // The border of a hollow one is drawn on its edge.
  const inset = isUp && body >= HOLLOW ? 0.75 : 0;
  const height = Math.max(0.5, lower - upper - 2 * inset);
  const corner = Math.min(2.5, body / 3);
  const path = isUp ? paths.up : paths.down;
  path.roundRect(x - body / 2 + inset, upper + inset, body - 2 * inset, height, corner);
}

/** Creates the paths of one frame, all of them empty. */
const createPaths = (): CandlePaths => ({
  up: new Path2D(),
  down: new Path2D(),
  wickUp: new Path2D(),
  wickDown: new Path2D(),
  volumeUp: new Path2D(),
  volumeDown: new Path2D(),
  closes: new Path2D(),
});

/** Finds the largest volume on screen, which is the highest bar. */
function mostVolume({ from, small, to }: ChartFrame): number {
  let most = 0;
  for (let i = from; i <= to; i++) most = Math.max(most, small[i]!.volume ?? 0);
  return most;
}

/** Creates what draws the candles, the line and the volume of one frame. */
export function createCandlePainter(brush: Brush, view: ChartView): (frame: ChartFrame) => void {
  const { context } = brush;
  /** Used again for every candle: a frame makes no objects for them. */
  const shape: CandleShape = { x: 0, top: 0, upper: 0, lower: 0, end: 0, close: 0, volume: 0, isUp: true };

  /** Works out one candle, on its way into the group it is joined with and on its way into the line. */
  const measure = (frame: ChartFrame, i: number, most: number): void => {
    const { big, bigPhase, phase } = frame;
    const { coarse, fine } = view;
    const share = view.joined.at;
    const flat = view.line.at;
    const one = frame.small[i]!;
    const j = Math.floor((i * fine - phase + bigPhase) / coarse);
    const whole = share ? (big[j] ?? one) : one;
    const close = mix(one.close, whole.close, share);
    const open = mix(mix(one.open, whole.open, share), close, flat);
    shape.x = frame.x(mix(i * fine - phase + fine / 2, j * coarse - bigPhase + coarse / 2, share));
    shape.top = frame.y(mix(mix(one.high, whole.high, share), close, flat));
    shape.end = frame.y(mix(mix(one.low, whole.low, share), close, flat));
    shape.upper = frame.y(Math.max(open, close));
    shape.lower = Math.max(shape.upper + 1.5, frame.y(Math.min(open, close)));
    shape.close = frame.y(close);
    shape.isUp = mix(one.close - one.open, whole.close - whole.open, share) >= 0;
    if (!most) return;
    // A group trades more than one of its candles, so its bar is measured against more.
    const mostOfGroup = most * (coarse / fine) * 0.7;
    shape.volume = mix((one.volume ?? 0) / most, (whole.volume ?? 0) / mostOfGroup, share) * VOLUME;
  };
  /** Collects all candles on screen in the paths of their colours. */
  const collect = (frame: ChartFrame, body: number): CandlePaths => {
    const paths = createPaths();
    const most = mostVolume(frame);
    for (let i = frame.from; i <= frame.to; i++) {
      measure(frame, i, most);
      const { close, isUp, volume, x } = shape;
      if (i === frame.from) paths.closes.moveTo(x, close);
      else paths.closes.lineTo(x, close);
      if (view.line.at < 1) addCandle(paths, shape, body);
      const bars = isUp ? paths.volumeUp : paths.volumeDown;
      if (most) bars.rect(x - body / 2, frame.floor - volume, body, volume);
    }
    return paths;
  };
  /** Fills one path with a colour, more or less transparent. */
  const fill = (path: Path2D, style: string, alpha: number): void => {
    context.globalAlpha = alpha;
    context.fillStyle = style;
    context.fill(path);
  };
  /** Draws wicks and bodies. They fade while they become a line. */
  const drawCandles = (paths: CandlePaths, isHollow: boolean): void => {
    const { down, up } = brush.color;
    const alpha = clamp(1 - view.line.at, 0, 1);
    fill(paths.wickUp, up, alpha);
    fill(paths.wickDown, down, alpha);
    fill(paths.down, down, alpha);
    fill(paths.up, up, isHollow ? alpha * 0.22 : alpha);
    if (!isHollow) return;
    context.globalAlpha = alpha;
    context.strokeStyle = up;
    context.lineWidth = 1.5;
    context.stroke(paths.up);
  };
  /** Draws the line through the closing prices. */
  const drawLine = (closes: Path2D): void => {
    context.globalAlpha = clamp(view.line.at, 0, 1);
    context.strokeStyle = brush.color.accent;
    context.lineWidth = 2.5;
    context.lineJoin = "round";
    context.stroke(closes);
  };
  return (frame) => {
    const { color } = brush;
    context.save();
    context.beginPath();
    context.rect(0, 0, frame.width, view.height);
    context.clip();
    const body = Math.max(1, mix(view.fine, view.coarse, view.joined.at) * frame.perCandle * BODY);
    const paths = collect(frame, body);
    fill(paths.volumeUp, color.up, 0.2);
    fill(paths.volumeDown, color.down, 0.2);
    if (view.line.at < 1) drawCandles(paths, body >= HOLLOW);
    if (view.line.at > 0) drawLine(paths.closes);
    context.globalAlpha = 1;
    context.restore();
  };
}
