// Something takes another place and another size: a tile grows into a panel, a row of tiles makes room for one. The layout changes at
// once; what is seen goes there from where it was. Nothing is stretched: a surface is cut to its size on the way, the parts on it slide,
// and only words that get larger are scaled. A second change on the way starts from the place and the speed everything has.
import { clamp } from "./utils.ts";
import { springValue, type SpringOptions } from "./spring.ts";

export interface ReshapeParts {
  /**
   * Boxes that change their size. `--reshape-top`, `-right`, `-bottom` and `-left` on a box say how far it reaches over its layout on
   * the way: what lies behind its content has to be that much larger.
   */
  surfaces: Iterable<HTMLElement>;
  /** Slide with their first corner. */
  slides?: Iterable<HTMLElement>;
  /** Slide and are scaled from one height to the other: words of another size. */
  scales?: Iterable<HTMLElement>;
  /** Go up and down with the lower edge of their box: what stands on the floor of a surface. */
  feet?: Iterable<HTMLElement>;
  /** Stay where they are seen, at the size they have, although their box moves: what fades on a surface that closes. */
  stays?: Iterable<HTMLElement>;
}

export interface ReshapeOptions extends Pick<SpringOptions, "stiffness" | "damping"> {
  /** Everything has arrived. Not called when another change took over. */
  onRest?: () => void;
}

export interface Reshaper {
  /** Runs `change` and lets the parts go to their new places. Reads the layout twice. */
  run(change: () => void, options?: ReshapeOptions): void;
  readonly isMoving: boolean;
  /** Everything is at its place, at once. */
  stop(): void;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}
type Kind = "surface" | "slide" | "scale" | "foot" | "stay";
interface Flight {
  element: HTMLElement;
  kind: Kind;
  from: Box;
  to: Box;
}

const SIDES = ["top", "right", "bottom", "left"] as const;
/** What is written during a flight and taken away after it. */
const WRITTEN = ["transform", "transform-origin", "clip-path", "overflow", "width", "height", ...SIDES.map((side) => `--reshape-${side}`)];

const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const between = (from: Box, to: Box, share: number): Box => ({
  x: mix(from.x, to.x, share),
  y: mix(from.y, to.y, share),
  width: mix(from.width, to.width, share),
  height: mix(from.height, to.height, share),
  radius: Math.max(0, mix(from.radius, to.radius, share)),
});

/**
 * @param root what the places are measured in: it must not move itself.
 * @param parts read before and after the change. A part that was not there before, or is not after, is simply there or gone.
 */
export function reshaper(root: HTMLElement, parts: () => ReshapeParts): Reshaper {
  let flights: Flight[] = [];
  let isRtl = false;

  const cut = ({ from, to }: Flight, share: number): string => {
    // Only as far as the place it has reserved behind its content.
    const now = between(from, to, clamp(share, 0, 1));
    const edges = [now.y - to.y, to.x + to.width - now.x - now.width, to.y + to.height - now.y - now.height, now.x - to.x];
    return `inset(${edges.map((edge) => `${edge.toFixed(2)}px`).join(" ")} round ${now.radius.toFixed(2)}px)`;
  };
  const place = ({ kind, from, to }: Flight, share: number): string => {
    const now = between(from, to, kind === "stay" ? 0 : share);
    if (kind === "foot") return `translate3d(0, ${(now.y + now.height - to.y - to.height).toFixed(2)}px, 0)`;
    const x = isRtl ? now.x + now.width - to.x - to.width : now.x - to.x;
    const move = `translate3d(${x.toFixed(2)}px, ${(now.y - to.y).toFixed(2)}px, 0)`;
    return kind === "scale" ? `${move} scale(${(now.height / to.height).toFixed(4)})` : move;
  };
  const value = springValue(1, {
    precision: 0.003,
    isTogether: true,
    // What stays has one place all the way: it is written before the start.
    pose: (share) =>
      flights
        .filter(({ kind }) => kind !== "stay")
        .map((flight) => [
          flight.element,
          flight.kind === "surface" ? ({ clipPath: cut(flight, share) } as Record<string, string>) : { transform: place(flight, share) },
        ]),
  });
  const clear = (): void => {
    for (const { element } of flights) for (const name of WRITTEN) element.style.removeProperty(name);
    flights = [];
  };
  const collect = (): [HTMLElement, Kind][] => {
    const { surfaces, slides = [], scales = [], feet = [], stays = [] } = parts();
    const named = (list: Iterable<HTMLElement>, kind: Kind): [HTMLElement, Kind][] => [...list].map((element) => [element, kind]);
    return [...named(surfaces, "surface"), ...named(slides, "slide"), ...named(scales, "scale"), ...named(feet, "foot"), ...named(stays, "stay")];
  };
  const measure = (list: readonly [HTMLElement, Kind][]): Map<HTMLElement, Box> => {
    const origin = root.getBoundingClientRect();
    return new Map(
      list.map(([element, kind]) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const radius = kind === "surface" ? parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0 : 0;
        return [element, { x: left - origin.left, y: top - origin.top, width, height, radius }];
      }),
    );
  };

  return {
    get isMoving() {
      return value.isMoving;
    },
    stop() {
      value.set(1);
      clear();
    },
    run(change, { stiffness = 300, damping = 30, onRest } = {}) {
      const share = value.get();
      const speed = value.velocity();
      const main = flights[0];
      const seen = new Map(value.isMoving ? flights.map(({ element, from, to, kind }) => [element, between(from, to, kind === "stay" ? 0 : share)]) : []);
      value.stop();
      clear();
      // What is under way is taken from the flight, the rest from the layout.
      const before = new Map([...measure(collect()), ...seen]);
      change();
      isRtl = getComputedStyle(root).direction === "rtl";
      const list = collect();
      for (const [element, kind] of list) {
        const old = kind === "stay" ? before.get(element) : undefined;
        // First the size it keeps: its place is measured with it.
        if (old?.width) Object.assign(element.style, { width: `${old.width}px`, height: `${old.height}px` });
      }
      const after = measure(list);
      flights = list.flatMap(([element, kind]) => {
        const from = before.get(element);
        const to = after.get(element)!;
        const isGone = !from?.width || !to.width;
        // What stays keeps its size as well: its own layout may be another one at the same place.
        const isSame = from && kind !== "stay" && (["x", "y", "width", "height"] as const).every((name) => Math.abs(from[name] - to[name]) < 0.5);
        if (!isGone && !isSame) return [{ element, kind, from, to }];
        if (kind === "stay") for (const name of ["width", "height"]) element.style.removeProperty(name);
        return [];
      });
      for (const { element, kind, from, to } of flights) {
        if (kind === "scale") element.style.transformOrigin = isRtl ? "100% 0" : "0 0";
        if (kind === "stay") element.style.transform = place({ element, kind, from, to }, 0);
        if (kind !== "surface") continue;
        element.style.overflow = "visible";
        const reach = [to.y - from.y, from.x + from.width - to.x - to.width, from.y + from.height - to.y - to.height, to.x - from.x];
        SIDES.forEach((side, i) => element.style.setProperty(`--reshape-${side}`, `${Math.max(0, Math.ceil(reach[i]!))}px`));
      }
      if (!flights.length) return void onRest?.();
      // The speed along the old way, as a speed along the new one.
      const next = main && flights.find(({ element }) => element === main.element);
      let velocity = 0;
      if (next && speed) {
        const way = (["x", "y", "width", "height"] as const).map((name) => [main.to[name] - main.from[name], next.to[name] - next.from[name]] as const);
        const length = way.reduce((sum, [, b]) => sum + b * b, 0);
        if (length > 1) velocity = clamp((speed * way.reduce((sum, [a, b]) => sum + a * b, 0)) / length, -12, 12);
      }
      value.set(0);
      value.to(1, {
        stiffness,
        damping,
        velocity,
        onRest() {
          clear();
          onRest?.();
        },
      });
    },
  };
}
