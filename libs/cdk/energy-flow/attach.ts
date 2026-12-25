// A day of power under a finger: streams that widen and thin out as the time goes by. Reads its parts by attribute:
//   [data-energy-flow]
//     [data-energy-stream=<name>] > path, path     the stream and the dots in it
//     [data-energy-place=<name>]                   `data-idle` while nothing goes through it
//       [data-energy-value]
//       [data-energy-store]                        in the battery's place: how full it is
//     [data-energy-time], [data-energy-text]
//     [data-energy-day]                            from its left edge to its right one, in every language
//       [data-energy-dot]                        as large as the day, in something that cuts it; what is seen of it stands in its first corner
//       input[type=range]                          a step of half an hour: keys and assistive technology
// The drift of the dots is a browser animation that slows down and ends: no script runs for it.
import { attachDrag, clamp, moveFocus, reducesMotion, setText, springValue, type Gesture, type SpringOptions } from "../gestures/index.tsx";
import { swapText } from "../text-transition/index.tsx";
import {
  ENERGY_STREAMS,
  energyAt,
  energyDay,
  energyFlows,
  energyLayout,
  energyMix,
  energyRibbons,
  type EnergyDay,
  type EnergyFlows,
  type EnergyLayout,
  type EnergyMoment,
  type EnergyPlace,
  type EnergyStream,
} from "./picture.ts";

export interface EnergyWords {
  time: string;
  /** What happens, in a sentence. */
  text: string;
  /** The number at each place. */
  values: Partial<Record<EnergyPlace, string>>;
  /** How full the battery is. */
  store?: string;
  /** Places nothing goes through. */
  idle: ReadonlySet<EnergyPlace>;
}

export interface EnergyFlowOptions {
  readonly moments: readonly EnergyMoment[];
  readonly from: number;
  readonly to: number;
  readonly now: number;
  readonly isOffGrid?: boolean;
  words: (moment: EnergyMoment, flows: EnergyFlows, at: number) => EnergyWords;
  /** Somebody looks at another moment; `null` when it is now again. */
  onScrub?: (at: number | null) => void;
}

export interface EnergyFlowController extends Gesture {
  /** `input` of the range input. */
  input(): void;
  /** Runs through all the time between, back to now. */
  goNow(): void;
  /** The data, the time or the words changed. */
  refresh(): void;
}

const HOUR = 3_600_000;
/** Of the range input. */
const STEP = HOUR / 2;
/** Near enough to now to mean it, in hours. */
const SNAP = 0.35;
/** The drift of the dots: pixels a second, the time it keeps its speed and the time it takes to stop, in seconds. */
const DRIFT = { speed: 34, steady: 4.5, stop: 1.8 } as const;
/** Distance of the dots. */
const GAP = 16;

const controllers = new WeakMap<HTMLElement, EnergyFlowController>();

export function attachEnergyFlow(root: HTMLElement, options: EnergyFlowOptions): EnergyFlowController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = <T extends Element = HTMLElement>(name: string): T => root.querySelector<T>(`[data-energy-${name}]`)!;
  const day = part("day");
  const dot = part("dot");
  const clock = part("time");
  const text = part("text");
  const store = root.querySelector("[data-energy-store]");
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const streams = ENERGY_STREAMS.map((name) => [name, [...(part<SVGGElement>(`stream=${name}`)?.children ?? [])] as SVGPathElement[]] as const);
  const places = new Map(
    [...root.querySelectorAll<HTMLElement>("[data-energy-place]")].map((place) => [
      place.getAttribute("data-energy-place") as EnergyPlace,
      [place, place.querySelector<HTMLElement>("[data-energy-value]")!] as const,
    ]),
  );

  let layout: EnergyLayout;
  let picture: EnergyDay;
  let width = 0;
  let from = 0;
  let isDragging = false;
  let isAway = false;
  /** What was painted last. */
  let current: EnergyMoment | undefined;
  /** What was seen when new data came. */
  let old: EnergyMoment | undefined;
  let drifts: Animation[] = [];
  let drifting = 0;

  const read = (): void => {
    layout = energyLayout(options.moments, options.isOffGrid);
    picture = energyDay(options.moments, options.from, options.to);
  };
  const hoursOf = (at: number): number => (at - options.from) / HOUR;
  const timeOf = (hours: number): number => options.from + hours * HOUR;
  const nowOf = (): number => hoursOf(options.now);
  const last = (): number => hoursOf(options.to);

  const set = (element: Element, name: string, value: string): void => {
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  const seen = (): EnergyMoment => {
    const moment = energyAt(options.moments, timeOf(time.get()));
    return old ? energyMix(old, moment, fresh.get()) : moment;
  };
  const paint = (): void => {
    const hours = time.get();
    const at = timeOf(hours);
    const moment = (current = seen());
    const flows = energyFlows(moment);
    const ribbons = energyRibbons(flows, layout);
    for (const [name, [stream, dots]] of streams as readonly (readonly [EnergyStream, SVGPathElement[]])[]) {
      if (!stream || !dots) continue;
      const { path, width: wide, dots: small } = ribbons[name];
      // A width of zero still draws the round ends.
      for (const path of [stream, dots]) path.style.visibility = wide ? "visible" : "hidden";
      set(stream, "stroke-width", String(wide));
      set(dots, "stroke-width", String(small));
      if (!wide) continue;
      set(stream, "d", path);
      set(dots, "d", path);
    }
    const words = options.words(moment, flows, at);
    for (const [name, [place, value]] of places) {
      setText(value, words.values[name] ?? "");
      place.toggleAttribute("data-idle", words.idle.has(name));
    }
    if (words.store && store) setText(store, words.store);
    setText(clock, words.time);
    if (text.getAttribute("data-text") !== words.text) {
      text.setAttribute("data-text", words.text);
      swapText(text, words.text, { animation: "status" });
    }
    dot.style.transform = energyDotPlace((at - options.from) / (options.to - options.from || 1), picture.y(at));
    input.setAttribute("aria-valuetext", `${words.time}. ${words.text}`);
    const away = Math.abs(hours - nowOf()) > 0.02;
    root.toggleAttribute("data-away", away);
    if (away || isAway) options.onScrub?.(away ? at : null);
    isAway = away;
  };

  /** Starts again from where the dots are, at the speed they have at first. */
  const drift = (): void => {
    const now = performance.now();
    // Still at full speed for a while.
    if (now - drifting < (DRIFT.steady - 2) * 1000 || reducesMotion()) return;
    const dots = streams.flatMap(([, [, path]]) => path ?? []);
    if (!dots[0]?.animate) return;
    const start = (parseFloat(getComputedStyle(dots[0]).strokeDashoffset) || 0) % GAP;
    drifting = now;
    const steady = DRIFT.speed * DRIFT.steady;
    // It comes to rest where it began: the picture at rest is the one of the server.
    const end = Math.ceil((steady + (DRIFT.speed * DRIFT.stop) / 2 - start) / GAP) * GAP;
    const total = DRIFT.steady + DRIFT.stop;
    for (const animation of drifts) animation.cancel();
    drifts = dots.map((path) =>
      path.animate(
        [
          { strokeDashoffset: String(start), easing: "linear" },
          { strokeDashoffset: String(start - steady), offset: DRIFT.steady / total, easing: "cubic-bezier(.33, .67, .67, 1)" },
          { strokeDashoffset: String(-end) },
        ],
        { duration: total * 1000 },
      ),
    );
  };

  const time = springValue(0, {
    precision: 0.02,
    draw: () => paint(),
  });
  /** Tells the slider where the time goes. Never on the way or under a finger: the next key counts from here, and it is laid out again. */
  const mark = (hours: number): void => {
    input.value = String(Math.round((hours * HOUR) / STEP));
  };
  const fresh = springValue(1, { precision: 0.01, draw: () => paint() });

  read();
  time.set(nowOf());

  const settle = (hours: number): number => {
    const target = clamp(hours, 0, last());
    return Math.abs(target - nowOf()) < SNAP ? nowOf() : target;
  };
  const go = (hours: number, spring: SpringOptions): void => {
    mark(hours);
    time.to(hours, spring);
  };
  const drag = attachDrag(day, {
    axis: "x",
    onStart() {
      width = day.clientWidth || 1;
      from = time.get();
      time.stop();
      isDragging = true;
      root.toggleAttribute("data-dragging", true);
      drift();
    },
    onMove({ x }) {
      time.set(clamp(from + (x / width) * last(), 0, last()));
      drift();
    },
    onEnd({ vx }) {
      isDragging = false;
      root.removeAttribute("data-dragging");
      const velocity = (vx / width) * last();
      go(settle(time.get() + velocity * 0.16), { velocity, stiffness: 120, damping: 22 });
      drift();
    },
    onTap(event) {
      const box = day.getBoundingClientRect();
      go(settle(((event.clientX - box.left) / (box.width || 1)) * last()), { stiffness: 170, damping: 26 });
      drift();
    },
  });

  const self: EnergyFlowController = {
    press: drag.press,
    cancel: drag.cancel,
    input() {
      time.to(clamp((input.valueAsNumber * STEP) / HOUR, 0, last()), { stiffness: 320, damping: 36 });
      drift();
    },
    goNow() {
      go(nowOf(), { stiffness: 90, damping: 19 });
      drift();
      // The button goes away.
      moveFocus(input);
    },
    refresh() {
      old = current;
      read();
      if (!isAway && !time.isMoving && !isDragging) {
        time.set(nowOf());
        mark(nowOf());
      }
      fresh.set(0);
      fresh.to(1, { stiffness: 320, damping: 36, velocity: 0, onRest: () => (old = undefined) });
      drift();
    },
    destroy() {
      drag.destroy();
      time.stop();
      fresh.stop();
      for (const animation of drifts) animation.cancel();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

/** Where the dot stands on the line of the day, never over its edge, in shares of its own size: it fills the day. The server writes the same. */
export const energyDotPlace = (share: number, y: number): string =>
  `translate3d(clamp(6px, ${(share * 100).toFixed(3)}%, 100% - 6px), ${(y * 100).toFixed(3)}%, 0)`;
