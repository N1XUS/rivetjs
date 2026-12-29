// `selectionPatches`: the marks of a group of buttons of which several can be chosen, or none. Neighbours that are painted as one shape move
// as one: a button that is chosen beside a chosen one grows out of it, one between two is met from both sides, and what is taken away goes
// back into the neighbour that stays. A button that stands alone grows and shrinks where it is.
// Spec: docs/design/specs/2026-12-24-tabs-pages-design.md.
//
// - At rest there is nothing of ours: a chosen button paints itself. For the time of a flight its background is see-through and the same
//   shapes stand under all words, in one layer at the end of the list.
// - Which buttons are one shape is read from the page: they touch, have no corners between them, no frame, and the same colour.
// - A background that is more than a colour with round corners has no flight: the styles of the app change it.
import { pairValue, reducesMotion, springValue, type PairValue, type SpringValue } from "../gestures/index.tsx";
import { loan } from "./lend.ts";
import { cornersOf, isClear, lookOf, radiusOf, type Corners } from "./look.ts";
import { CHOSEN, isShown, placesAlong, watchList, type Place } from "./places.ts";
import { movingWindow, type Axis, type Look, type MovingWindow } from "./window.ts";

export interface SelectionPatchesOptions {
  /** The box the buttons are in. */
  readonly list: () => HTMLElement | null | undefined;
  /** Selector of a button. A chosen one has `data-selected="true"`. */
  readonly items: string;
  /** Read when something moves. @default "x" */
  readonly axis?: () => Axis;
}

export interface SelectionPatches {
  readonly isMoving: boolean;
  /** Right before the choice changes: remembers what is to be seen now. */
  note(): void;
  /** Right after it changed: every shape sets off to what is chosen now. */
  go(): void;
  /** Everything is where it belongs, at once. */
  end(): void;
}

/** Critically damped, looks finished after 200 ms. */
const PACE = 26;
const SPRING = { stiffness: PACE * PACE, damping: 2 * PACE };
/** How much of its height a shape grows by when it appears. */
const GROWTH = 0.45;

/** How a button is painted. */
interface Paint {
  look: Look;
  /** The background as the app wrote it, without what shines through. */
  colour: string;
  corners: Corners;
  /** It lies over a picture and shows it: two of them must not lie on each other. */
  isSheer: boolean;
}

interface Item extends Place {
  element: HTMLElement;
  isOn: boolean;
  /** `null`: it has no background. `undefined`: one that cannot be drawn by us. */
  paint: Paint | null | undefined;
}

/** Buttons that are one shape. */
interface Run extends Place {
  paint: Paint;
  radius: string;
  /** Corners of the ends, along the axis. */
  round: readonly [start: number, end: number];
}

interface Patch {
  /** Of the present way. */
  window: MovingWindow | undefined;
  spot: PairValue;
  /** 0 to 1: grown out of nothing. */
  size: SpringValue;
  /** The middle it grows from, and the least size. */
  middle: number;
  least: number;
  run: Run;
}

interface Flight {
  list: HTMLElement;
  layer: HTMLElement;
  patches: Patch[];
  watcher: { disconnect(): void };
  /** Every button without its own background, and how it is painted when it is not chosen. */
  plain: Map<HTMLElement, Paint | null>;
  /** Of the chosen buttons. */
  colours: Map<HTMLElement, string>;
  /** Styles that keep the paint of a button from fading. */
  hushed: Map<HTMLElement, Record<string, string>>;
}

export function selectionPatches(options: SelectionPatchesOptions): SelectionPatches {
  const { list: listOf, items: ITEM } = options;
  const axisOf = (): Axis => options.axis?.() ?? "x";
  const { placeOf, intoList, snapOf } = placesAlong(axisOf, true);
  const styles = loan();
  let seen: Item[] | undefined;
  let flight: Flight | undefined;

  const itemsOf = (list: HTMLElement): HTMLElement[] => [...list.querySelectorAll<HTMLElement>(ITEM)].filter((item) => !item.closest("[data-selection-mark]"));

  const paintOf = (element: HTMLElement, list: HTMLElement): Paint | null | undefined => {
    const style = getComputedStyle(element);
    const colour = style.backgroundColor;
    // Over a picture the colour stays as see-through as it is.
    const solid = lookOf(element, list, true);
    const look = solid ?? lookOf(element, undefined, true);
    if (!look) return undefined;
    if (!look.frame && isClear(colour)) return null;
    return { look, colour, corners: cornersOf(style, element.offsetWidth, element.offsetHeight), isSheer: !solid };
  };
  const read = (list: HTMLElement): Item[] => {
    const into = intoList(list);
    const snap = snapOf(list);
    return itemsOf(list)
      .map((element) => ({ element, isOn: element.matches(CHOSEN), paint: paintOf(element, list), ...snap(into(placeOf(element))) }))
      .sort((a, b) => a.start - b.start);
  };

  /** The chosen buttons, the ones that look like one shape together. */
  const runsOf = (items: readonly Item[]): Run[] => {
    const isX = axisOf() === "x";
    // Corners at the start and at the end, along the axis.
    const [starts, ends, way] = isX ? ([[0, 3], [1, 2], 0] as const) : ([[0, 1], [3, 2], 1] as const);
    const runs: Item[][] = [];
    for (const item of items) {
      if (!item.isOn || !item.paint) continue;
      const last = runs.at(-1)?.at(-1);
      const isJoined =
        last?.paint &&
        Math.abs(item.start - last.end) < 0.75 &&
        Math.abs(item.top - last.top) < 0.75 &&
        Math.abs(item.bottom - last.bottom) < 0.75 &&
        !last.paint.look.frame &&
        !item.paint.look.frame &&
        ends.every((i) => !last.paint!.corners[i][way]) &&
        starts.every((i) => !item.paint!.corners[i][way]);
      if (isJoined) runs.at(-1)!.push(item);
      else runs.push([item]);
    }
    return runs.map((run) => {
      const [first, last] = [run[0]!, run.at(-1)!];
      // The button under the pointer is darker than the shape.
      const paint = (run.find((item) => !item.element.matches(":hover, [data-hovered=true]")) ?? first).paint!;
      const corners = [0, 1, 2, 3].map((i) => ((starts as readonly number[]).includes(i) ? first : last).paint!.corners[i]!) as unknown as Corners;
      const far = (which: readonly number[]): number => Math.max(...which.map((i) => corners[i]![way]));
      return { start: first.start, end: last.end, top: first.top, bottom: first.bottom, paint, radius: radiusOf(corners), round: [far(starts), far(ends)] };
    });
  };

  const land = (): void => {
    if (!flight) return;
    const { list, layer, patches, watcher, plain, colours, hushed: still } = flight;
    flight = undefined;
    watcher.disconnect();
    for (const { spot, size } of patches) {
      spot.stop();
      size.stop();
    }
    layer.remove();
    styles.giveBack();
    // From the colour of the shape into the one a button has under a pointer.
    const items = itemsOf(list).filter((item) => plain.has(item));
    for (const item of items)
      styles.lend(item, { ...still.get(item), "background-color": (item.matches(CHOSEN) ? colours.get(item) : plain.get(item)?.colour) ?? "transparent" });
    for (const item of items) void getComputedStyle(item).backgroundColor;
    styles.giveBack();
  };

  /** Everything but the paint of a button keeps its transition: the words change their colour on their own. */
  const quiet = (item: HTMLElement): Record<string, string> => {
    const { transitionProperty, transitionDuration, transitionDelay } = getComputedStyle(item);
    const names = transitionProperty.split(", ");
    const paints = ["background-color", "border-color", "border-radius"];
    const fill = (values: string): string => {
      const list = values.split(", ");
      return [...names.map((_, i) => list[i % list.length]!), ...paints.map(() => "0s")].join(", ");
    };
    if (transitionProperty === "none") return {};
    return {
      "transition-property": [...names, ...paints].join(", "),
      "transition-duration": fill(transitionDuration),
      "transition-delay": fill(transitionDelay),
    };
  };
  let hushed: Flight["hushed"] = new Map();

  const patchOf = (run: Run, from: number, to: number, size: number): Patch => {
    const patch: Patch = {
      window: undefined,
      spot: undefined as never,
      size: undefined as never,
      middle: (from + to) / 2,
      least: 1 - GROWTH * Math.min(1, (run.bottom - run.top) / Math.max(1, to - from)),
      run,
    };
    patch.spot = pairValue([from, to], { pose: (start, end) => patch.window?.pose(start, end) ?? [], precision: () => 1 });
    patch.size = springValue(size, {
      precision: 0.01,
      pose: (value) =>
        patch.window ? [[patch.window.element, { transform: `scale(${patch.least + (1 - patch.least) * value})`, opacity: Math.min(1, value / GROWTH) }]] : [],
    });
    return patch;
  };
  /** A new window for a patch that has another way to go now, where the old one is. */
  const reframe = (patch: Patch, run: Run, to: readonly [number, number], layer: HTMLElement): void => {
    const [from, end] = patch.spot.get();
    const [start, last] = [Math.min(from, to[0]) - 1, Math.max(end, to[1]) + 1];
    patch.run = run;
    patch.window = movingWindow(layer.ownerDocument, axisOf(), { ...run.paint.look, radius: run.radius });
    patch.window.lay({ start, size: last - start, top: run.top, height: run.bottom - run.top });
    const middle = `${patch.middle - start}px`;
    patch.window.element.style.transformOrigin = axisOf() === "x" ? `${middle} 50%` : `50% ${middle}`;
    layer.append(patch.window.element);
  };

  /** Shares `whole` out among `parts` that lie in it, in order. Two of them lie over each other by their corners, or there would be a notch. */
  const share = (whole: Run | readonly [number, number], parts: readonly (readonly [number, number])[], round: readonly [number, number]) => {
    const [start, end] = "start" in whole ? [whole.start, whole.end] : whole;
    const cuts = parts.slice(1).map((part, i) => (parts[i]![1] + part[0]) / 2);
    return parts.map((_, i) => {
      const from = i ? Math.max(start, cuts[i - 1]! - round[0]) : start;
      const to = i < cuts.length ? Math.min(end, cuts[i]! + round[1]) : end;
      return [Math.min(from, to), Math.max(from, to)] as const;
    });
  };

  return {
    get isMoving() {
      return flight !== undefined;
    },
    note() {
      seen = undefined;
      const list = listOf();
      if (!list || !isShown(list)) return;
      hushed = new Map(itemsOf(list).map((item) => [item, flight?.hushed.get(item) ?? quiet(item)]));
      seen = read(list);
    },
    go() {
      const before = seen;
      seen = undefined;
      const list = listOf();
      if (!list || !before || (flight && flight.list !== list)) return land();
      const old = flight;
      const isNew = new Set(before.filter((item) => item.element.matches(CHOSEN) !== item.isOn).map((item) => item.element));
      if (!isNew.size) return;
      const stop = (): void => (old ? land() : styles.giveBack());
      if (reducesMotion()) return stop();
      // What is chosen now, as it will rest, not on the way there. Before anything is measured: a transition that has begun goes on.
      for (const [item, still] of hushed) styles.lend(item, still);
      if (!isShown(list)) return stop();
      for (const item of old?.plain.keys() ?? []) for (const name of ["background-color", "border-color"]) item.style.removeProperty(name);
      const items = read(list);
      const hide = (item: HTMLElement): void => styles.lend(item, { "background-color": "transparent", "border-color": "transparent" });
      const isMoved =
        items.length !== before.length || items.some((item, i) => item.element !== before[i]!.element || Math.abs(item.start - before[i]!.start) > 1);
      const isKnown = [...before, ...items].every((item) => item.paint !== undefined || !(item.isOn || isNew.has(item.element)));
      const runs = runsOf(items);
      if (isMoved || !isKnown) return stop();

      const layer = list.ownerDocument.createElement("div");
      layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;margin:0;pointer-events:none;z-index:-1";
      layer.setAttribute("data-selection-mark", "");
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;
      const plain = new Map(old?.plain);
      const colours = new Map<HTMLElement, string>();
      for (const [i, item] of items.entries()) {
        const was = before[i]!;
        if (isNew.has(item.element) && !plain.has(item.element)) plain.set(item.element, (item.isOn ? was : item).paint ?? null);
        else if (item.isOn && !plain.has(item.element)) plain.set(item.element, null);
        const run = runs.find((one) => one.start <= item.start && one.end >= item.end);
        if (item.isOn && run) colours.set(item.element, run.paint.colour);
      }
      for (const item of items) {
        const paint = plain.get(item.element);
        if (!paint) continue;
        const plate = movingWindow(list.ownerDocument, axisOf(), { ...paint.look, radius: radiusOf(paint.corners) });
        plate.lay({ start: item.start, size: item.end - item.start, top: item.top, height: item.bottom - item.top });
        for (const [element, style] of plate.pose(item.start, item.end)) Object.assign((element as HTMLElement).style, style);
        layer.append(plate.element);
      }

      const patches = old?.patches ?? [];
      if (!old) for (const run of runsOf(before)) patches.push(patchOf(run, run.start, run.end, 1));
      patches.sort((a, b) => a.spot.get()[0] - b.spot.get()[0]);
      const spots = patches.map((patch) => patch.spot.get());
      const meets = (i: number, run: Run): boolean => Math.min(spots[i]![1], run.end) - Math.max(spots[i]![0], run.start) > 1;
      const ways: { patch: Patch; run: Run; to: readonly [number, number]; size: 0 | 1 }[] = [];
      const targets = runs.map((run) => {
        const own = patches.flatMap((_, i) => (meets(i, run) ? [i] : []));
        return new Map(
          share(
            run,
            own.map((i) => spots[i]!),
            run.round,
          ).map((to, k) => [own[k]!, to]),
        );
      });
      patches.slice().forEach((patch, i) => {
        const next = runs.flatMap((run, k) => (targets[k]!.has(i) ? [{ run, to: targets[k]!.get(i)! }] : []));
        if (!next.length) return ways.push({ patch, run: patch.run, to: spots[i]!, size: 0 });
        const parts = share(
          spots[i]!,
          next.map(({ run }) => [run.start, run.end] as const),
          patch.run.round,
        );
        next.forEach(({ run, to }, k) => {
          if (!k && next.length > 1) patch.spot.set(...parts[0]!);
          ways.push({ patch: k ? patchOf(run, ...parts[k]!, patch.size.get()) : patch, run, to, size: 1 });
        });
      });
      runs.forEach((run, k) => {
        if (!targets[k]!.size) ways.push({ patch: patchOf(run, run.start, run.end, 0), run, to: [run.start, run.end], size: 1 });
      });

      // See-through shapes on each other would show where they meet. No shapes: only the words change.
      const isShared = ways.some((way) => way.run.paint.isSheer && ways.some((other) => other !== way && other.size && way.size && other.run === way.run));
      if (isShared || !ways.length) return stop();

      old?.watcher.disconnect();
      for (const item of plain.keys()) hide(item);
      if (getComputedStyle(list).position === "static") styles.lend(list, { position: "relative" });
      styles.lend(list, { isolation: "isolate" });
      list.append(layer);
      const now: Flight = { list, layer, patches: ways.map(({ patch }) => patch), watcher: watchList(list, itemsOf(list), land), plain, colours, hushed };
      flight = now;
      let left = ways.length * 2;
      const arrive = (): void => {
        if (!--left && flight === now) land();
      };
      for (const { patch, run, to, size } of ways) {
        // From the middle it is at: a shape that leaves shrinks where it is.
        if (!size && patch.size.get() === 1) {
          const [from, end] = patch.spot.get();
          patch.middle = (from + end) / 2;
          patch.least = 1 - GROWTH * Math.min(1, (run.bottom - run.top) / Math.max(1, end - from));
        }
        reframe(patch, run, to, layer);
        patch.spot.to(to, { ...SPRING, onRest: arrive });
        patch.size.to(size, { ...SPRING, onRest: arrive });
      }
      old?.layer.remove();
    },
    end() {
      seen = undefined;
      land();
    },
  };
}
