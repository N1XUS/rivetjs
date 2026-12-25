// `attachCalendarViewMotion`: one camera for days, months and years. Going out, the days shrink into the tile of their month while the tiles
// come into the picture around it; going in it is the same way back. The next page of years slides in like a month does.
// Spec: docs/design/specs/2026-12-24-calendars-design.md.
//
// - One number, how far out the camera is (0 days, 1 months, 2 years), drives every layer: `transform` and `opacity`, played by the browser.
//   A press on the way turns it round, from the place and with the speed it has.
// - The page has the new view already when this is called. Nothing is laid out while it moves.
// - Known are only the layers (`data-calendar-layer`) and the tile the way leads through. In a layer of tiles their box moves (its first child).
//   A list of years (`list`) scrolls: there the years themselves move, those that can be seen, and the list cuts them. Sizes and places are
//   read when it starts.
// - `data-moving` on a layer: it is in the picture, also when the page says it is closed.
import { clamp, directionOf, reducesMotion, springValue } from "../gestures/index.tsx";
import type { AnyCalendarState } from "../state/calendar.ts";
import { lender, UNANCHORED } from "./motion-around.ts";
import { scaleOf } from "./motion-box.ts";
import type { CalendarLayer, CalendarViewMotion } from "./view-types.ts";

export type { CalendarLayer, CalendarViewMotion } from "./view-types.ts";
export interface CalendarViewMotionOptions {
  /** Views change at once. Read when something moves. */
  readonly isDisabled?: boolean;
}

/** Critically damped, looks finished after 280 ms. */
const PACE = 23;
const SPRING = { stiffness: PACE * PACE, damping: 2 * PACE };
/** So much larger the tiles are when the days fill the picture. */
const NEAR = 1.9;
/** The days do not get smaller than this. */
const SMALLEST = 0.3;
/** Share of the way after which what is left is gone, and from which on what comes is there. */
const GONE = 130 / 300;
const COMES = [70 / 300, 220 / 300] as const;
const LEVELS: readonly CalendarLayer[] = ["days", "months", "years"];
const LIST: readonly CalendarLayer[] = ["days", "list"];

interface Layer {
  level: number;
  /** What moves: the grids of the days, the box in a layer of tiles, the years of a list. */
  parts: { element: HTMLElement; origin: string }[];
  /** What fades: the grids of the days, the layer. */
  shades: HTMLElement[];
  /** From the middle of the picture to the tile the way leads through, and how wide that is. */
  x: number;
  y: number;
  share: number;
}

const px = (value: number): string => `${+value.toFixed(2)}px`;

export function attachCalendarViewMotion(state: AnyCalendarState, options: CalendarViewMotionOptions = {}): CalendarViewMotion {
  const { lend, giveBack } = lender();
  let layers: Layer[] = [];
  let names = LEVELS;
  let isGone = false;
  let pages: { element: HTMLElement; at: number }[] = [];
  let slide: { stage: HTMLElement; step: number } | undefined;

  const root = (): HTMLElement | null => document.querySelector<HTMLElement>(`[data-rv-calendar="${state.id}"]`);
  const layerOf = (level: number): HTMLElement | null => root()?.querySelector<HTMLElement>(`[data-calendar-layer=${names[level]}]`) ?? null;
  const isMode = (): boolean => !options.isDisabled && typeof Element.prototype.animate === "function" && !document.hidden;

  /* ---- The camera. */
  const pose = (z: number): [HTMLElement, Record<string, string | number>][] =>
    layers.flatMap((layer, i) => {
      const nearer = layers[i - 1];
      const further = layers[i + 1];
      let transform = "translate(0px, 0px) scale(1)";
      let opacity = 1;
      if (nearer && z < layer.level) {
        // Its tiles, larger, around the one that fills the picture.
        const c = clamp((z - nearer.level) / (layer.level - nearer.level), 0, 1);
        const s = NEAR + (1 - NEAR) * c;
        const [from, till] = COMES;
        transform = `translate(${px(-layer.x * s * (1 - c))}, ${px(-layer.y * s * (1 - c))}) scale(${s})`;
        opacity = clamp((c - from) / (till - from), 0, 1);
      } else if (further && z > layer.level) {
        // On its way into its tile.
        const c = clamp((z - layer.level) / (further.level - layer.level), 0, 1);
        const s = NEAR + (1 - NEAR) * c;
        transform = `translate(${px(further.x * s * c)}, ${px(further.y * s * c)}) scale(${(s / NEAR) * (1 - c) + Math.max(further.share, SMALLEST) * c})`;
        opacity = clamp(1 - c / GONE, 0, 1);
      }
      const style = (element: HTMLElement): Record<string, string | number> => (layer.shades.includes(element) ? { transform, opacity } : { transform });
      return [
        ...layer.parts.map(({ element }): [HTMLElement, Record<string, string | number>] => [element, style(element)]),
        ...(layer.level ? layer.shades.map((element): [HTMLElement, Record<string, string | number>] => [element, { opacity }]) : []),
      ];
    });
  const camera = springValue(0, { pose, precision: 0.01 });
  const rest = (): void => {
    for (const { shades } of layers) for (const shade of shades) shade.removeAttribute("data-moving");
    layers = [];
    giveBack();
  };

  /** Where everything lies. Reads only, but for the first line. */
  const measure = (levels: readonly number[]): void => {
    const calendar = root()!;
    rest();
    // Before anything is read: the page may have hidden what is on its way out.
    for (const level of levels) if (level) layerOf(level)!.setAttribute("data-moving", "");
    const grids = [...calendar.querySelectorAll<HTMLElement>("[role=grid]")];
    const scale = scaleOf(calendar);
    const far = layerOf(Math.max(...levels))!;
    const box = far.getBoundingClientRect();
    const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const partOf = (element: HTMLElement): Layer["parts"][number] => {
      const { left, top } = element.getBoundingClientRect();
      return { element, origin: `${px((middle.x - left) / scale)} ${px((middle.y - top) / scale)}` };
    };
    layers = levels.map((level) => {
      if (!level) return { level, parts: grids.map(partOf), shades: grids, x: 0, y: 0, share: 1 };
      const layer = layerOf(level)!;
      const isList = names === LIST;
      const tile = isList
        ? (layer.querySelector<HTMLElement>("[data-selected]") ?? (layer.firstElementChild as HTMLElement | null))
        : // None: another page was turned to. Then it goes through the middle.
          layer.querySelector<HTMLElement>('[data-calendar-tile][tabindex="0"]');
      const place = tile?.getBoundingClientRect();
      const x = place ? (place.left + place.width / 2 - middle.x) / scale : 0;
      // A year that was scrolled away: the way leads over the edge it is behind.
      const y = place ? clamp(place.top + place.height / 2 - middle.y, -box.height / 2, box.height / 2) / scale : 0;
      // Seen at one of the two ends: from near, or as the list lies there.
      const isSeen = (element: Element): boolean => {
        const { top, bottom } = element.getBoundingClientRect();
        const near = middle.y + y * scale;
        const half = box.height / 2;
        return bottom > Math.min(box.top, near - half / NEAR) && top < Math.max(box.bottom, near + half / NEAR);
      };
      return {
        level,
        parts: (isList ? ([...layer.children] as HTMLElement[]).filter(isSeen) : [layer.firstElementChild as HTMLElement]).map(partOf),
        shades: [layer],
        x,
        y,
        share: place && box.width ? place.width / box.width : SMALLEST,
      };
    });
    // They stay where they lie while what they are anchored to moves.
    const seats = layers.flatMap(({ level, shades: [layer] }) => {
      const { top, height } = getComputedStyle(layer!);
      return level ? [[layer!, { top, height }] as const] : [];
    });
    for (const [layer, seat] of seats) lend(layer, seat);
    for (const grid of grids) lend(grid, UNANCHORED);
    for (const { level, parts, shades } of layers) {
      for (const { element, origin } of parts) lend(element, { "transform-origin": origin, transform: "", transition: "none" });
      // `hidden`, not `clip`: a list stays where it was scrolled to.
      for (const shade of shades) lend(shade, { visibility: "visible", opacity: "", transition: "none", ...(level ? { overflow: "hidden" } : {}) });
    }
  };

  /* ---- Pages of years. */
  const slidePose = (x: number): [HTMLElement, Record<string, string>][] =>
    slide
      ? [
          [slide.stage, { transform: `translateX(${px(-x)})` }],
          ...pages.map((page): [HTMLElement, Record<string, string>] => [page.element, { transform: `translateX(${px(page.at * slide!.step - x)})` }]),
        ]
      : [];
  const strip = springValue(0, { pose: slidePose });
  const endSlide = (): void => {
    if (!slide) return;
    strip.stop();
    strip.set(0);
    for (const page of pages) page.element.remove();
    pages = [];
    slide = undefined;
    giveBack();
  };

  const run = (from: CalendarLayer, to: CalendarLayer): void => {
    endSlide();
    const old = names;
    names = from === "list" || to === "list" ? LIST : LEVELS;
    if (old !== names) {
      camera.stop();
      camera.set(names.indexOf(from));
      rest();
    }
    const target = names.indexOf(to);
    const start = camera.isMoving ? clamp(camera.get(), 0, 2) : names.indexOf(from);
    const velocity = camera.velocity();
    camera.stop();
    const levels = [0, 1, 2].filter(
      (level) =>
        level >= Math.min(Math.floor(start), target) &&
        level <= Math.max(Math.ceil(start), target) &&
        (!level || layerOf(level)?.querySelector("[data-calendar-tile], [data-selected]")),
    );
    if (!root() || !isMode() || levels.length < 2 || !levels.includes(target)) return rest();
    if (reducesMotion()) {
      rest();
      if (names === LIST) return;
      const parts = target ? [layerOf(target)!] : [...root()!.querySelectorAll<HTMLElement>("[role=grid]")];
      for (const part of parts) part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      return;
    }
    // The months are on their way, and move the same boxes.
    if ([...root()!.querySelectorAll("[role=grid]")].some((grid) => !layers.length && grid.getAnimations().length)) state.motion?.end();
    measure(levels);
    camera.set(start);
    camera.to(target, { ...SPRING, velocity, onRest: rest });
  };
  /** Asked for, and what was shown before the first of several. */
  let asked: { from: CalendarLayer; to: CalendarLayer } | undefined;

  return {
    change(from, to) {
      if (asked) return void (asked.to = to);
      asked = { from, to };
      // The tiles, and the weeks of another month, are in the page by then.
      queueMicrotask(() => {
        const change = asked!;
        asked = undefined;
        if (!isGone && change.from !== change.to) run(change.from, change.to);
      });
    },
    turn(view, side, change) {
      const layer = layerOf(LEVELS.indexOf(view));
      const stage = layer?.firstElementChild as HTMLElement | null | undefined;
      // Months stay, only the year changes.
      if (!layer || !stage || view === "months" || !isMode() || reducesMotion() || camera.isMoving) return change();
      const x = strip.isMoving ? strip.get() : 0;
      const velocity = strip.velocity();
      strip.stop();
      const { left, top, width, height } = stage.getBoundingClientRect();
      const outer = layer.getBoundingClientRect();
      const scale = scaleOf(layer);
      const { columnGap } = getComputedStyle(stage);
      const step = outer.width / scale + (parseFloat(columnGap) || 0);
      const old = stage.cloneNode(true) as HTMLElement;
      for (const each of [old, ...old.querySelectorAll<HTMLElement>("*")])
        for (const name of ["id", "data-rk", "data-calendar-tile", "tabindex"]) each.removeAttribute(name);
      old.inert = true;
      old.setAttribute("aria-hidden", "true");
      const { borderLeftWidth, borderTopWidth } = getComputedStyle(layer);
      const own = slide ? -x : 0;
      Object.assign(old.style, {
        position: "absolute",
        margin: "0",
        left: px((left - outer.left) / scale - parseFloat(borderLeftWidth) - own + layer.scrollLeft),
        top: px((top - outer.top) / scale - parseFloat(borderTopWidth) + layer.scrollTop),
        width: px(width / scale),
        height: px(height / scale),
        boxSizing: "border-box",
      });
      const way = side * directionOf(layer);
      for (const page of pages) page.at -= way;
      pages.push({ element: old, at: -way });
      lend(layer, { overflow: "clip" });
      lend(stage, { transform: "" });
      layer.append(old);
      change();
      slide = { stage, step };
      strip.set(x - way * step);
      const limit = PACE * Math.abs(strip.get());
      strip.to(0, { ...SPRING, velocity: clamp(velocity, -limit, limit), onRest: endSlide });
    },
    get isMoving() {
      return asked !== undefined || camera.isMoving || strip.isMoving;
    },
    destroy() {
      isGone = true;
      endSlide();
      camera.stop();
      rest();
    },
  };
}
