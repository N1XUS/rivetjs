// Prices as candles, on one canvas.
//
//   [data-candle-chart]
//     [data-candle-price]        text: the price now
//     [data-candle-note]         text: what is read, or what the chart is
//     [data-candle-plot]         position: relative; its size is the size of the canvas
//       [data-candle-still]      the picture of the server; goes when the canvas has drawn
//       [data-candle-canvas]
//       [data-candle-color=ink|muted|line|up|down|accent|surface]   empty elements whose text colour is used
//       input[type=range]        one step per candle: keys and assistive technology
//     [data-candle-now]          a button, on show while the root has [data-away]
//
// A mouse points by moving and pans by dragging; one finger pans, two fingers zoom, a finger that rests points. Up and down is the
// page's. Everything is drawn in one loop that sleeps when nothing moves, off screen and in a hidden tab; live prices wait for it.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { moveOn, moving, put } from "../effects/moving.ts";
import { claimTouch, clamp, isSideways, reducesMotion, resist, tick } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { BODY, EDGE, groupCandles, phaseOf, priceRange, priceStep, SLOT, STILL, timeStep, type Candle } from "./data.ts";

export interface CandleChartOptions {
  /** The past, oldest first. Read again when it is another array. */
  data: readonly Candle[];
  /** The candle of this moment. The same `time` as the last one replaces it, a later one follows it. */
  last?: Candle;
  /** Milliseconds one candle of the data lasts. @default the distance of the first two */
  step?: number;
  /** How many neighbours are joined into one. @default 1 */
  size?: number;
  /** One line through the closing prices instead of candles. */
  isLine?: boolean;
  /** The price as text above the chart. */
  format: (price: number) => string;
  /** A price in a tag beside the plot, where there is room for a few digits. @default format */
  formatPrice?: (price: number) => string;
  /** Decimal sign in `format`. @default "." */
  decimal?: string;
  /** A price on the axis; `step` is the distance to the next one. */
  formatAxis: (price: number, step: number) => string;
  /** A time below; `step` is the distance to the next one, in milliseconds. */
  formatTime: (time: number, step: number) => string;
  /** The words under the price: what is read, or the name of the chart. */
  note: (candle: Candle | null) => string;
  /** One candle for somebody who does not see it. */
  describe: (candle: Candle) => string;
  onRead?: (candle: Candle | null) => void;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface CandleChartController {
  readonly reading: Candle | null;
  /** The candles on screen, as they are grouped now. */
  visible(): Candle[];
  /** Hand over a `pointerdown` that came before the controller. */
  press(event: PointerEvent): void;
  /** `pointermove` and `pointerleave` of a mouse. */
  hover(event: PointerEvent): void;
  /** `keydown` of the range input: plus and minus zoom, Escape ends reading. */
  key(event: KeyboardEvent): void;
  /** `input` and `blur` of the range input. */
  input(): void;
  blur(): void;
  /** Zooms about the middle: 1.5 is closer, 1 / 1.5 further away. */
  zoom(by: number): void;
  /** Back to the newest candle. */
  now(): void;
  /** New prices, another size, a line. Costs nothing until the next frame. */
  refresh(): void;
  destroy(): void;
}

/** Pixels of the narrowest and the widest candle. */
const NARROW = 3;
const WIDE = 40;
/** A finger that rests this long points. */
const REST = 260;
const JOIN = { stiffness: 95, damping: 19.5 };
const COLORS = ["ink", "muted", "line", "up", "down", "accent", "surface"] as const;

type Mode = "" | "wait" | "pan" | "point" | "zoom";

export function attachCandleChart(root: HTMLElement, options: CandleChartOptions): CandleChartController {
  const find = <E extends HTMLElement>(name: string): E | null => root.querySelector<E>(`[data-candle-${name}]`);
  const plot = find("plot")!;
  const canvas = find<HTMLCanvasElement>("canvas")!;
  const context = canvas.getContext("2d")!;
  const input = plot.querySelector<HTMLInputElement>("input[type=range]");
  const priceText = find("price");
  const note = find("note");
  const view = root.ownerDocument.defaultView!;
  let color = {} as Record<(typeof COLORS)[number], string>;
  let font = "";
  const readLook = (): void => {
    color = Object.fromEntries(COLORS.map((name) => [name, getComputedStyle(find(`color=${name}`)!).color])) as typeof color;
    font = `13px ${getComputedStyle(plot).fontFamily}`;
  };

  /* Data */
  let given: readonly Candle[] | undefined;
  let base: Candle[] = [];
  let step = 1;
  /** Groups by size, continued with every new candle. */
  let groups = new Map<number, Candle[]>();
  const phases = (size: number): number => phaseOf(base[0]?.time ?? 0, step, size);
  const group = (size: number): Candle[] => {
    let known = groups.get(size);
    if (!known) groups.set(size, (known = groupCandles(base, size, phases(size))));
    return known;
  };
  /** Returns how many candles are new. */
  const readData = (): number => {
    const before = base.length;
    const { data, last } = options;
    if (data !== given) {
      given = data;
      base = [...data];
      step = options.step ?? Math.max(1, (data[1]?.time ?? 1) - (data[0]?.time ?? 0));
      groups = new Map();
    }
    if (last) {
      const end = base.at(-1);
      if (!end || last.time > end.time) base.push(last);
      else if (last.time === end.time) base[base.length - 1] = last;
      for (const [size, known] of groups) if (size > 1) groupCandles(base, size, phases(size), known);
    }
    return base.length - before;
  };
  readData();

  /* View: `right` is the base candle at the right edge of the plot, `scale` the logarithm of pixels per base candle. */
  let size = options.size ?? 1;
  /** Two sizes while they join or come apart, and how far they are joined. */
  let fine = size;
  let coarse = size;
  const joined = moving(0, JOIN.stiffness, JOIN.damping);
  const scale = moving(Math.log(SLOT / size), JOIN.stiffness, JOIN.damping);
  const pixels = (): number => Math.exp(scale.at);
  const edgeAt = (perCandle: number): number => base.length + EDGE.gap / perCandle;
  const right = moving(edgeAt(SLOT / size), 160, 24);
  const line = moving(options.isLine ? 1 : 0, 190, 27);
  let follows = true;
  let speed = 0;
  let width = 0;
  let height = 0;
  let [low, high] = priceRange(group(size), group(size).length - STILL, group(size).length);
  let shownLast = base.at(-1)?.close ?? 0;
  let cross: { x: number; y: number | undefined } | null = null;
  let reading: Candle | null = null;
  let isDrawn = false;

  const wide = (): number => width - EDGE.right;
  /** The furthest place to the left. */
  const start = (perCandle = pixels()): number => Math.min(edgeAt(perCandle), wide() / perCandle);
  const wake = (): void => wakeDrawing(plot);
  const goTo = (at: number, spring: { stiffness: number; damping: number } = { stiffness: 160, damping: 24 }, from = 0): void => {
    speed = 0;
    right.to = at;
    right.speed = from;
    Object.assign(right, spring);
    if (reducesMotion()) put(right, at);
    wake();
  };

  /* Drawing */
  const tagText = (price: number): string => (options.formatPrice ?? options.format)(price);
  const tagAt = (x: number, y: number, text: string, wideness: number, fill: string): void => {
    context.fillStyle = fill;
    context.beginPath();
    context.roundRect(x - wideness / 2, y - 12, wideness, 24, 12);
    context.fill();
    context.fillStyle = color.surface;
    context.textAlign = "center";
    context.fillText(text, x, y + 0.5);
  };
  const dashed = (dash: number[], stroke: string, ...points: [number, number, number, number][]): void => {
    context.setLineDash(dash);
    context.strokeStyle = stroke;
    context.lineWidth = 1;
    context.beginPath();
    for (const [x1, y1, x2, y2] of points) {
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
    }
    context.stroke();
    context.setLineDash([]);
  };
  const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

  const draw = (seconds: number): boolean => {
    const still = reducesMotion();
    let goesOn = false;
    for (const [value, precision] of [
      [joined, 0.002],
      [scale, 0.001],
      [right, 0.01],
      [line, 0.004],
    ] as const) {
      if (still) put(value, value.to);
      else if (moveOn(value, seconds, precision)) goesOn = true;
    }
    if (!goesOn && fine !== coarse && joined.at === joined.to) {
      fine = coarse = size;
      put(joined, 0);
    }
    // A throw slows down by friction; at either end a spring takes over with the speed that is left.
    if (speed) {
      speed *= Math.exp(-2.4 * seconds);
      const next = right.at + speed * seconds;
      const [from, to] = [start(), edgeAt(pixels())];
      if (next < from || next > to) {
        follows = next > to;
        goTo(clamp(next, from, to), { stiffness: 150, damping: 24 }, speed);
      } else if (Math.abs(speed * pixels()) < 14) {
        speed = 0;
        follows = right.at > base.length - 2;
      } else put(right, next);
      goesOn = true;
    }
    if (!width || !base.length) return false;
    const w = wide();
    const perCandle = pixels();
    const xOf = (at: number): number => w - (right.at - at) * perCandle;
    const small = group(fine);
    const big = group(coarse);
    const [phase, bigPhase] = [phases(fine), phases(coarse)];
    const share = joined.at;
    const from = Math.max(0, Math.floor((right.at - w / perCandle + phase) / fine) - 1);
    const to = Math.min(small.length - 1, Math.ceil((right.at + phase) / fine));

    const [nextLow, nextHigh] = priceRange(small, from, to);
    const ease = still ? 1 : 1 - Math.exp(-seconds * 11);
    low += (nextLow - low) * ease;
    high += (nextHigh - high) * ease;
    if (Math.abs(nextLow - low) + Math.abs(nextHigh - high) > (high - low) * 0.002) goesOn = true;
    const now = base.at(-1)!;
    shownLast += (now.close - shownLast) * (still ? 1 : 1 - Math.exp(-seconds * 14));
    if (Math.abs(now.close - shownLast) > (high - low) * 0.0005) goesOn = true;
    else shownLast = now.close;

    const floor = height - EDGE.bottom;
    const bottom = floor - EDGE.volume;
    const yOf = (price: number): number => EDGE.top + ((high - price) / (high - low)) * (bottom - EDGE.top);
    const lastY = yOf(shownLast);
    const isLastUp = now.close >= now.open;

    /* What is read. It is settled first: the labels make room for it. */
    let read: { candle: Candle; x: number; y: number } | undefined;
    if (cross) {
      const all = group(size);
      const own = phases(size);
      const j = clamp(Math.floor((right.at - (w - cross.x) / perCandle + own) / size), 0, all.length - 1);
      const candle = all[j]!;
      read = { candle, x: xOf(j * size - own + size / 2), y: clamp(cross.y ?? yOf(candle.close), EDGE.top - 6, floor) };
    }
    if ((read?.candle ?? null) !== reading) {
      reading = read?.candle ?? null;
      options.onRead?.(reading);
    }
    const words = options.note(reading);
    if (note && note.textContent !== words) note.textContent = words;

    context.clearRect(0, 0, width, height);
    context.font = font;
    context.textBaseline = "middle";
    context.lineWidth = 1;
    context.textAlign = "left";
    const lines = priceStep(high - low);
    for (let n = Math.ceil(low / lines); n * lines < high; n++) {
      const y = yOf(n * lines);
      if (y < EDGE.top - 6 || y > floor - 24) continue;
      context.strokeStyle = color.line;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(w, y);
      context.stroke();
      context.fillStyle = color.muted;
      if (Math.abs(y - lastY) > 19 && !(read && Math.abs(y - read.y) < 19)) context.fillText(options.formatAxis(n * lines, lines), w + 10, y);
    }
    const every = timeStep(step, perCandle);
    context.textAlign = "center";
    context.fillStyle = color.muted;
    const [firstBase, lastBase] = [Math.max(1, Math.floor(right.at - w / perCandle)), Math.min(base.length - 1, Math.ceil(right.at))];
    for (let i = firstBase; i <= lastBase; i++) {
      const { time } = base[i]!;
      if (Math.floor(time / every) === Math.floor(base[i - 1]!.time / every)) continue;
      const x = xOf(i);
      if (x > 24 && x < w - 20 && !(read && Math.abs(x - read.x) < 54)) context.fillText(options.formatTime(time, every), x, height - 13);
    }

    context.save();
    context.beginPath();
    context.rect(0, 0, w, height);
    context.clip();
    const body = Math.max(1, mix(fine, coarse, share) * perCandle * BODY);
    // A candle that rose is hollow: its direction can be told without its colour.
    const isHollow = body >= 5;
    const many = coarse / fine;
    let most = 0;
    for (let i = from; i <= to; i++) most = Math.max(most, small[i]!.volume ?? 0);
    const paths = { up: new Path2D(), down: new Path2D(), wickUp: new Path2D(), wickDown: new Path2D(), volumeUp: new Path2D(), volumeDown: new Path2D() };
    const closes = new Path2D();
    for (let i = from; i <= to; i++) {
      const one = small[i]!;
      const j = Math.floor((i * fine - phase + bigPhase) / coarse);
      const whole = share ? (big[j] ?? one) : one;
      const close = mix(one.close, whole.close, share);
      const open = mix(mix(one.open, whole.open, share), close, line.at);
      const top = yOf(mix(mix(one.high, whole.high, share), close, line.at));
      const end = yOf(mix(mix(one.low, whole.low, share), close, line.at));
      const x = xOf(mix(i * fine - phase + fine / 2, j * coarse - bigPhase + coarse / 2, share));
      const isUp = mix(one.close - one.open, whole.close - whole.open, share) >= 0;
      const upper = yOf(Math.max(open, close));
      const lower = Math.max(upper + 1.5, yOf(Math.min(open, close)));
      if (i === from) closes.moveTo(x, yOf(close));
      else closes.lineTo(x, yOf(close));
      if (line.at < 1) {
        const wick = isUp ? paths.wickUp : paths.wickDown;
        wick.rect(x - 0.75, top, 1.5, Math.max(0, upper - top));
        wick.rect(x - 0.75, lower, 1.5, Math.max(0, end - lower));
        const inset = isUp && isHollow ? 0.75 : 0;
        (isUp ? paths.up : paths.down).roundRect(
          x - body / 2 + inset,
          upper + inset,
          body - 2 * inset,
          Math.max(0.5, lower - upper - 2 * inset),
          Math.min(2.5, body / 3),
        );
      }
      if (!most) continue;
      const tall = mix((one.volume ?? 0) / most, (whole.volume ?? 0) / (most * many * 0.7), share) * 30;
      (isUp ? paths.volumeUp : paths.volumeDown).rect(x - body / 2, floor - tall, body, tall);
    }
    const fill = (path: Path2D, style: string, alpha: number): void => {
      context.globalAlpha = alpha;
      context.fillStyle = style;
      context.fill(path);
    };
    fill(paths.volumeUp, color.up, 0.2);
    fill(paths.volumeDown, color.down, 0.2);
    if (line.at < 1) {
      const alpha = clamp(1 - line.at, 0, 1);
      fill(paths.wickUp, color.up, alpha);
      fill(paths.wickDown, color.down, alpha);
      fill(paths.down, color.down, alpha);
      fill(paths.up, color.up, isHollow ? alpha * 0.22 : alpha);
      if (isHollow) {
        context.globalAlpha = alpha;
        context.strokeStyle = color.up;
        context.lineWidth = 1.5;
        context.stroke(paths.up);
      }
    }
    if (line.at > 0) {
      context.globalAlpha = clamp(line.at, 0, 1);
      context.strokeStyle = color.accent;
      context.lineWidth = 2.5;
      context.lineJoin = "round";
      context.stroke(closes);
    }
    context.globalAlpha = 1;
    context.restore();

    const middle = w + 4 + (EDGE.right - 10) / 2;
    if (lastY > EDGE.top - 10 && lastY < floor) {
      dashed([2, 4], isLastUp ? color.up : color.down, [0, lastY, w, lastY]);
      if (!read || Math.abs(lastY - read.y) > 22) tagAt(middle, lastY, tagText(shownLast), EDGE.right - 10, isLastUp ? color.up : color.down);
    }
    if (read) {
      dashed([3, 4], color.muted, [read.x, EDGE.top - 6, read.x, floor], [0, read.y, w, read.y]);
      tagAt(middle, read.y, tagText(high - ((read.y - EDGE.top) / (bottom - EDGE.top)) * (high - low)), EDGE.right - 10, color.ink);
      const text = options.formatTime(read.candle.time, step);
      const own = context.measureText(text).width + 20;
      tagAt(clamp(read.x, own / 2, w - own / 2), height - 13, text, own, color.ink);
    }
    root.toggleAttribute("data-away", right.to < base.length - 3 * fine);
    if (!isDrawn) {
      isDrawn = true;
      root.setAttribute("data-drawn", "");
    }
    return goesOn;
  };

  /* The price as text: at most once per frame, whatever comes in. */
  let written = "";
  const writePrice = (): void => {
    const now = base.at(-1);
    const text = now ? options.format(now.close) : "";
    if (!priceText || !now || text === written) return;
    const direction = Math.sign(now.close - (priced ?? now.close));
    if (direction) priceText.dataset.direction = direction > 0 ? "up" : "down";
    rollNumber(priceText, text, {
      value: now.close,
      previousValue: priced,
      decimal: options.decimal ?? ".",
      motion: "step",
      tint: direction < 0 ? color.down : color.up,
    });
    written = text;
    priced = now.close;
  };
  let priced = base.at(-1)?.close;
  let isDirty = false;

  /* Pointers */
  const fingers = new Map<number, { x: number; y: number }>();
  let mode: Mode = "";
  let box: DOMRect | undefined;
  let press = { x: 0, y: 0, at: 0 };
  let pinch = { distance: 1, pixels: 1, at: 0 };
  let trail: [at: number, time: number][] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen: Event | undefined;
  const pointOf = (event: MouseEvent): { x: number; y: number } => {
    box ??= plot.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const forgetBox = (): void => {
    box = undefined;
  };
  const read = (at: typeof cross): void => {
    cross = at;
    wake();
  };
  const zoomTo = (next: number, at: number, x: number): void => {
    const perCandle = clamp(next, NARROW / size, WIDE / size);
    put(scale, Math.log(perCandle));
    put(right, clamp(at + (wide() - x) / perCandle, start(perCandle), edgeAt(perCandle)));
    follows = right.at > base.length - 2;
    speed = 0;
    wake();
  };
  const release = claimTouch(
    plot,
    (dx, dy) => fingers.size > 1 || mode === "point" || mode === "pan" || (mode === "wait" && Math.hypot(dx, dy) > 4 && isSideways(dx, dy)),
  );
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    if (event.isPrimary && fingers.size) {
      // Whatever is still counted was lost.
      fingers.clear();
      listen(false);
      mode = "";
    }
    if (event.button || fingers.size === 2) return;
    if (!fingers.size) {
      forgetBox();
      listen(true);
    }
    const point = pointOf(event);
    fingers.set(event.pointerId, point);
    speed = 0;
    put(right, right.at);
    clearTimeout(timer);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()] as [typeof point, typeof point];
      mode = "zoom";
      cross = null;
      put(scale, scale.at);
      pinch = { distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), pixels: pixels(), at: right.at - (wide() - (a.x + b.x) / 2) / pixels() };
      return;
    }
    press = { ...point, at: right.at };
    trail = [[right.at, event.timeStamp]];
    mode = "wait";
    if (event.pointerType === "mouse") {
      event.preventDefault();
      // The keys go on from here. A mouse needs no ring for that.
      input?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
      return;
    }
    const rested = Math.max(0, performance.now() - event.timeStamp);
    timer = setTimeout(
      () => {
        if (mode !== "wait") return;
        mode = "point";
        root.ownerDocument.getSelection()?.removeAllRanges();
        if (!options.isSilent) tick(10);
        read(point);
      },
      Math.max(0, REST - (Number.isFinite(rested) ? rested : 0)),
    );
  };
  function move(event: PointerEvent): void {
    if (!fingers.has(event.pointerId)) return;
    if (event.pointerType === "mouse" && !event.buttons) return up(event);
    const point = pointOf(event);
    fingers.set(event.pointerId, point);
    if (mode === "zoom") {
      const [a, b] = [...fingers.values()] as [typeof point, typeof point | undefined];
      if (b) zoomTo((pinch.pixels * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.distance, pinch.at, (a.x + b.x) / 2);
    } else if (mode === "point") read(point);
    else if (mode === "wait") {
      const [dx, dy] = [point.x - press.x, point.y - press.y];
      if (Math.hypot(dx, dy) < 5) return;
      clearTimeout(timer);
      if (event.pointerType !== "mouse" && !isSideways(dx, dy)) {
        mode = "";
        return;
      }
      mode = "pan";
      press.x = point.x;
      cross = null;
      root.ownerDocument.getSelection()?.removeAllRanges();
    }
    if (mode !== "pan") return;
    const at = press.at - (point.x - press.x) / pixels();
    const [from, to] = [start(), edgeAt(pixels())];
    const limit = (wide() / pixels()) * 0.4;
    put(right, at < from ? from + resist(at - from, limit) : at > to ? to + resist(at - to, limit) : at);
    trail.push([right.at, event.timeStamp]);
    if (trail.length > 10) trail.shift();
    wake();
  }
  function up(event: PointerEvent): void {
    if (!fingers.delete(event.pointerId)) return;
    clearTimeout(timer);
    const was = mode;
    if (fingers.size) {
      // One of two fingers left: the other one pans on.
      const [rest] = [...fingers.values()];
      press = { ...rest!, at: right.at };
      trail = [[right.at, event.timeStamp]];
      mode = "pan";
      return;
    }
    listen(false);
    mode = "";
    if (was === "point") read(null);
    if (was !== "pan") return;
    const last = trail.at(-1)!;
    const first = trail.find(([, time]) => last[1] - time < 80) ?? last;
    const isThrown = event.type === "pointerup" && last[1] > first[1] && event.timeStamp - last[1] < 60 && !reducesMotion();
    speed = isThrown ? ((last[0] - first[0]) / (last[1] - first[1])) * 1000 : 0;
    const [from, to] = [start(), edgeAt(pixels())];
    if (right.at < from || right.at > to) {
      follows = right.at > to;
      goTo(clamp(right.at, from, to), { stiffness: 150, damping: 24 }, speed);
    } else follows = right.at > base.length - 2;
    wake();
  }
  const hover = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || fingers.size) return;
    const point = pointOf(event);
    const isInside = event.type !== "pointerleave" && point.x >= 0 && point.x < wide() && point.y >= 0 && point.y < height;
    if (isInside || cross) read(isInside ? point : null);
  };
  const wheel = (event: WheelEvent): void => {
    if (event.ctrlKey) {
      event.preventDefault();
      const { x } = pointOf(event);
      zoomTo(pixels() * Math.exp(-event.deltaY * 0.012), right.at - (wide() - x) / pixels(), x);
    } else if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      speed = 0;
      put(right, clamp(right.at + event.deltaX / pixels(), start(), edgeAt(pixels())));
      follows = right.at > base.length - 2;
      wake();
    }
  };
  const menu = (event: Event): void => {
    if (mode === "point" || (mode === "wait" && (seen as PointerEvent).pointerType !== "mouse")) event.preventDefault();
  };
  plot.addEventListener("pointerdown", down);
  plot.addEventListener("pointermove", hover);
  plot.addEventListener("pointerleave", hover);
  plot.addEventListener("wheel", wheel, { passive: false });
  plot.addEventListener("contextmenu", menu);
  view.addEventListener("scroll", forgetBox, { capture: true, passive: true });
  view.addEventListener("resize", forgetBox);

  const describe = (index: number): void => {
    const all = group(size);
    if (!input || !all.length) return;
    input.max = String(all.length - 1);
    input.value = String(index);
    input.setAttribute("aria-valuetext", options.describe(all[index]!));
  };
  const zoom = (by: number): void => {
    const next = clamp(Math.exp(scale.to) * by, NARROW / size, WIDE / size);
    const middle = right.to - wide() / Math.exp(scale.to) / 2;
    scale.to = Math.log(next);
    goTo(follows ? edgeAt(next) : clamp(middle + wide() / next / 2, start(next), edgeAt(next)), JOIN);
  };

  readLook();
  describe(Math.max(0, group(size).length - 1));
  startDrawing(plot, {
    interval: 0,
    draw(seconds) {
      if (isDirty) {
        isDirty = false;
        writePrice();
        if (!cross) describe(Math.max(0, group(size).length - 1));
      }
      return draw(seconds);
    },
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      const density = Math.min(2, view.devicePixelRatio || 1);
      canvas.width = width * density;
      canvas.height = height * density;
      context.setTransform(density, 0, 0, density, 0, 0);
      forgetBox();
      if (follows) put(right, edgeAt(pixels()));
      // Setting the size wiped the picture.
      if (isDrawn) draw(0.016);
    },
    recheck: readLook,
  });

  const self: CandleChartController = {
    get reading() {
      return reading;
    },
    visible() {
      const all = group(size);
      const own = phases(size);
      const from = Math.max(0, Math.floor((right.at - wide() / pixels() + own) / size));
      return all.slice(from, Math.ceil((right.at + own) / size) + 1);
    },
    press: down,
    hover,
    key(event) {
      const by = { "+": 1.5, "=": 1.5, "-": 1 / 1.5, _: 1 / 1.5 }[event.key];
      if (by && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        zoom(by);
      } else if (event.key === "Escape" && cross) {
        event.preventDefault();
        read(null);
      }
    },
    input() {
      const all = group(size);
      const index = clamp(Math.round(input?.valueAsNumber ?? 0) || 0, 0, all.length - 1);
      const at = index * size - phases(size) + size / 2;
      const room = 24 / pixels();
      const [from, to] = [right.at - wide() / pixels() + room, right.at - room];
      // The candle that is read stays on screen.
      if (at < from) put(right, Math.max(start(), at + wide() / pixels() - room));
      else if (at > to) put(right, Math.min(edgeAt(pixels()), at + room));
      speed = 0;
      follows = right.at > base.length - 2;
      describe(index);
      read({ x: wide() - (right.at - at) * pixels(), y: undefined });
    },
    blur() {
      if (!fingers.size) read(null);
    },
    zoom,
    now() {
      follows = true;
      goTo(edgeAt(Math.exp(scale.to)), { stiffness: 120, damping: 22 });
    },
    refresh() {
      const added = readData();
      if (added < 0) follows = true;
      const next = options.size ?? 1;
      if (next !== size) {
        // The smaller candles go to the places of the big ones, or come out of them.
        const isJoining = next > size;
        if (fine === coarse) {
          [fine, coarse] = isJoining ? [size, next] : [next, size];
          put(joined, isJoining ? 0 : 1);
        } else if (isJoining) coarse = next;
        else fine = next;
        // Asked again halfway, it goes on or turns around from there.
        joined.to = isJoining ? 1 : 0;
        const middle = right.at - wide() / pixels() / 2;
        size = next;
        scale.to = Math.log(SLOT / next);
        cross = null;
        const perCandle = SLOT / next;
        goTo(follows ? edgeAt(perCandle) : Math.min(edgeAt(perCandle), Math.max(start(perCandle), middle + wide() / perCandle / 2)), JOIN);
      } else if (added && follows && !mode) goTo(edgeAt(Math.exp(scale.to)));
      line.to = options.isLine ? 1 : 0;
      isDirty = true;
      wake();
    },
    destroy() {
      clearTimeout(timer);
      listen(false);
      release();
      stopDrawing(plot);
      if (priceText) stopNumberRoll(priceText);
      plot.removeEventListener("pointerdown", down);
      plot.removeEventListener("pointermove", hover);
      plot.removeEventListener("pointerleave", hover);
      plot.removeEventListener("wheel", wheel);
      plot.removeEventListener("contextmenu", menu);
      view.removeEventListener("scroll", forgetBox, { capture: true });
      view.removeEventListener("resize", forgetBox);
    },
  };
  return self;
}
