// `pageSlide`: a row of page numbers with a fixed number of places on its way to another page. The mark glides to the new page, numbers that
// stay slide to their new places, one that has no place any more goes on by one place and fades, a new one comes from the other side.
// Spec: docs/design/specs/2026-12-24-tabs-pages-design.md.
//
// - An item is known by its element: a list keyed by page keeps the element of a number.
// - The chosen button paints itself at rest. On the way a box that looks like it moves under all words, and the buttons are see-through.
// - What does not change its place is not touched, so buttons beside the numbers stand still under the finger.
import { pairValue, reducesMotion, type PairValue } from "../gestures/index.tsx";
import { loan } from "./lend.ts";
import { isClear, lookOf } from "./look.ts";
import { pictureOf } from "./mark.ts";
import { isShown, placesAlong, watchList, type Place } from "./places.ts";
import { movingWindow, type Look, type MovingWindow } from "./window.ts";

export interface PageSlideOptions {
  /** The row. Its children are the places. */
  readonly list: () => HTMLElement | null | undefined;
  /** Selector of the chosen button in it, which paints itself. */
  readonly chosen: string;
  /** Selector of what stands for the pages left out: it comes and goes in its place, the numbers slide. */
  readonly gap?: string;
}

export interface PageSlide {
  readonly isMoving: boolean;
  /** Right before the page changes: remembers what is to be seen now. */
  note(): void;
  /** Right after it changed. `direction`: `1` to a later page, `-1` to an earlier one. */
  go(direction: number): void;
  /** Everything is where it belongs, at once. */
  end(): void;
}

/** Critically damped, looks finished after 220 ms. What leaves is quicker. */
const spring = (pace: number) => ({ stiffness: pace * pace, damping: 2 * pace });
const SPRING = spring(26);
const LEAVING = spring(30);

/** Something that slides: where it is, and how much of its way out of nothing or into nothing it has, 0 to 100. */
interface Mover {
  spot: PairValue;
  /** Where the layout has it. */
  place: number;
}

interface Mark {
  spot: PairValue;
  frame: MovingWindow | undefined;
  button: HTMLElement;
  colour: string;
}

interface Flight {
  list: HTMLElement;
  layer: HTMLElement;
  rests: Map<HTMLElement, Place>;
  movers: Map<HTMLElement, Mover>;
  /** Everything that is not there yet. */
  moving: Set<PairValue>;
  mark: Mark | undefined;
  /** Styles that keep the paint of a button from fading. */
  hushed: Map<HTMLElement, Record<string, string>>;
  watcher: { disconnect(): void };
}

interface Seen {
  list: HTMLElement;
  items: Map<HTMLElement, { rest: Place; at: number; share: number }>;
  mark: readonly [start: number, end: number] | undefined;
  hushed: Flight["hushed"];
}

const clamp = (share: number): number => Math.min(1, Math.max(0, share));

export function pageSlide({ list: listOf, chosen: CHOSEN, gap: GAP }: PageSlideOptions): PageSlide {
  const { placeOf, intoList, snapOf } = placesAlong(() => "x", true);
  const styles = loan();
  let seen: Seen | undefined;
  let flight: Flight | undefined;

  const itemsOf = (list: HTMLElement): HTMLElement[] =>
    ([...list.children] as HTMLElement[]).filter((item) => !item.hasAttribute("data-selection-mark") && item.offsetWidth > 0);
  /** How far an item is from its place at the moment. */
  const awayOf = (item: HTMLElement): number => {
    const { transform } = getComputedStyle(item);
    return !transform || transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
  };
  const isGap = (item: HTMLElement): boolean => !!GAP && !!item.querySelector(GAP);

  const placesOf = (list: HTMLElement): Flight["rests"] => {
    const into = intoList(list);
    return new Map(
      itemsOf(list).map((item) => {
        // Not `placeOf`: that takes a transform for a press.
        const { left, right, top, bottom } = item.getBoundingClientRect();
        const { start, end, ...rest } = into({ start: left, end: right, top, bottom });
        const away = awayOf(item);
        return [item, { start: start - away, end: end - away, ...rest }];
      }),
    );
  };
  const markOf = (list: HTMLElement): (Place & { button: HTMLElement; look: Look; colour: string }) | undefined => {
    const button = [...list.querySelectorAll<HTMLElement>(CHOSEN)].find((one) => one.offsetWidth && !one.closest("[data-selection-mark]"));
    if (!button) return undefined;
    // Over a picture the colour stays as see-through as it is.
    const look = lookOf(button, list, true) ?? lookOf(button, undefined, true);
    const colour = getComputedStyle(button).backgroundColor;
    if (!look || (!look.frame && isClear(colour))) return undefined;
    const item = itemsOf(list).find((one) => one.contains(button));
    const away = item ? awayOf(item) : 0;
    const { start, end, top, bottom } = intoList(list)(placeOf(button));
    return { button, look, colour, ...snapOf(list)({ start: start - away, end: end - away, top, bottom }) };
  };

  /** Everything but the paint of a button keeps its transition: the words change their colour on their own. */
  const quiet = (button: HTMLElement): Record<string, string> => {
    const { transitionProperty, transitionDuration, transitionDelay } = getComputedStyle(button);
    if (transitionProperty === "none") return {};
    const names = transitionProperty.split(", ");
    const add = (values: string): string => {
      const all = values.split(", ");
      return [...names.map((_, i) => all[i % all.length]!), "0s", "0s"].join(", ");
    };
    return {
      "transition-property": [...names, "background-color", "border-color"].join(", "),
      "transition-duration": add(transitionDuration),
      "transition-delay": add(transitionDelay),
    };
  };

  const land = (): void => {
    if (!flight) return styles.giveBack();
    const { layer, mark, moving, hushed, watcher } = flight;
    flight = undefined;
    watcher.disconnect();
    for (const spot of moving) spot.stop();
    layer.remove();
    styles.giveBack();
    if (!mark?.button.isConnected) return;
    // From the colour of the mark into the one a button has under a pointer.
    styles.lend(mark.button, { ...hushed.get(mark.button), "background-color": mark.colour });
    void getComputedStyle(mark.button).backgroundColor;
    styles.giveBack();
  };

  const start = (list: HTMLElement): Flight => {
    const layer = list.ownerDocument.createElement("div");
    layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;margin:0;pointer-events:none;z-index:-1";
    layer.setAttribute("data-selection-mark", "");
    layer.setAttribute("aria-hidden", "true");
    layer.inert = true;
    return { list, layer, rests: new Map(), movers: new Map(), moving: new Set(), mark: undefined, hushed: new Map(), watcher: { disconnect() {} } };
  };
  const send = (now: Flight, spot: PairValue, to: readonly [number, number], pace: typeof SPRING, done?: () => void): void => {
    now.moving.add(spot);
    spot.to(to, {
      ...pace,
      onRest() {
        done?.();
        now.moving.delete(spot);
        if (!now.moving.size && flight === now) land();
      },
    });
  };
  const moverOf = (element: HTMLElement, place: number, from: readonly [number, number], fade: (share: number) => number): Mover => {
    const mover: Mover = { place, spot: undefined as never };
    mover.spot = pairValue([from[0], from[1]], {
      pose: (at, share) => [[element, { transform: `translateX(${at - mover.place}px)`, opacity: clamp(fade(share / 100)) }]],
      precision: () => 1,
    });
    return mover;
  };

  return {
    get isMoving() {
      return flight !== undefined;
    },
    note() {
      seen = undefined;
      const list = listOf();
      if (!list || reducesMotion() || !isShown(list) || (flight && flight.list !== list)) return;
      const buttons = [...list.querySelectorAll<HTMLElement>("button, a")].filter((button) => !button.closest("[data-selection-mark]"));
      const hushed = new Map(buttons.map((button) => [button, flight?.hushed.get(button) ?? quiet(button)]));
      const items: Seen["items"] = new Map();
      // In flight nothing has to be measured.
      for (const [item, rest] of flight?.rests ?? placesOf(list)) {
        const [at, share] = flight?.movers.get(item)?.spot.get() ?? [rest.start, 100];
        items.set(item, { rest, at, share });
      }
      const mark = flight ? undefined : markOf(list);
      seen = { list, items, mark: flight?.mark?.spot.get() ?? (mark && [mark.start, mark.end]), hushed };
    },
    go(direction) {
      const before = seen;
      seen = undefined;
      const list = listOf();
      if (!list || !before || before.list !== list) return land();
      const now = flight ?? start(list);
      if (now.mark) styles.giveBack(now.mark.button);
      // Before anything is measured: a colour that has begun to fade is read on its way.
      for (const [button, still] of before.hushed) if (button.isConnected) styles.lend(button, still);
      if (!isShown(list)) return land();

      const places = placesOf(list);
      const mark = markOf(list);
      // A number that has just come.
      if (mark && !before.hushed.has(mark.button)) {
        before.hushed.set(mark.button, quiet(mark.button));
        styles.lend(mark.button, before.hushed.get(mark.button)!);
      }
      const isRtl = getComputedStyle(list).direction === "rtl";
      // The way of the numbers that stay. Nobody stays: one place, against the direction.
      const pitch = Math.max(0, ...[...places.values()].slice(1, -1).map((place) => place.end - place.start));
      const shift = [...places].map(([item, place]) => (before.items.get(item)?.rest.start ?? place.start) - place.start).find((way) => Math.abs(way) > 0.5);
      const way = shift === undefined ? direction * (isRtl ? -1 : 1) * pitch : shift;

      const moves: (() => void)[] = [];
      for (const [item, place] of places) {
        const was = before.items.get(item);
        let mover = now.movers.get(item);
        if (!mover) {
          if (was && Math.abs(was.at - place.start) < 0.5) continue;
          // A new one is to be seen when it is nearly there.
          mover = was
            ? moverOf(item, place.start, [was.at, 100], () => 1)
            : moverOf(item, place.start, [place.start + (isGap(item) ? 0 : way), 0], (share) => share * 1.6 - 0.6);
          now.movers.set(item, mover);
        }
        const { spot } = mover;
        mover.place = place.start;
        moves.push(() => send(now, spot, [place.start, 100], SPRING));
      }
      for (const [item, was] of before.items) {
        if (places.has(item)) continue;
        const old = now.movers.get(item);
        if (old) {
          now.moving.delete(old.spot);
          old.spot.stop();
          now.movers.delete(item);
        }
        const { start: at, end, top, bottom } = was.rest;
        const ghost = pictureOf(item, null);
        ghost.removeAttribute("data-selected");
        ghost.style.cssText = `position:absolute;box-sizing:border-box;margin:0;left:${at}px;top:${top}px;width:${end - at}px;height:${bottom - top}px;display:flex;min-width:0;animation:none`;
        for (const button of ghost.querySelectorAll<HTMLElement>("button, a")) {
          button.removeAttribute("data-active");
          button.style.cssText += ";background:none;border-color:transparent;transition:none;outline:0;box-shadow:none";
        }
        now.layer.append(ghost);
        // One that was still coming goes back as pale as it was.
        const { spot } = moverOf(ghost, at, [was.at, was.share], (share) => share * 1.7 - 0.7);
        spot.set(was.at, was.share);
        moves.push(() => send(now, spot, [at - (isGap(item) ? 0 : way), 0], LEAVING, () => ghost.remove()));
      }

      const from = before.mark;
      const isGliding = !!mark && !!from && (Math.abs(from[0] - mark.start) > 0.5 || Math.abs(from[1] - mark.end) > 0.5);
      now.mark?.frame?.element.remove();
      if (mark && (isGliding || moves.length)) {
        const at = from ?? ([mark.start, mark.end] as const);
        const moved: Mark = now.mark ?? { spot: undefined as never, frame: undefined, button: mark.button, colour: mark.colour };
        moved.spot ??= pairValue([at[0], at[1]], { pose: (a, b) => moved.frame?.pose(a, b) ?? [], precision: () => 1 });
        Object.assign(moved, { button: mark.button, colour: mark.colour, frame: movingWindow(list.ownerDocument, "x", mark.look) });
        const [first, last] = [Math.min(at[0], mark.start) - 1, Math.max(at[1], mark.end) + 1];
        moved.frame!.lay({ start: first, size: last - first, top: mark.top, height: mark.bottom - mark.top });
        now.layer.prepend(moved.frame!.element);
        now.mark = moved;
        if (isGliding) moves.push(() => send(now, moved.spot, [mark.start, mark.end], SPRING));
        else for (const [element, style] of moved.frame!.pose(mark.start, mark.end)) Object.assign((element as HTMLElement).style, style);
      } else {
        if (now.mark) now.moving.delete(now.mark.spot);
        now.mark?.spot.stop();
        now.mark = undefined;
      }
      if (!moves.length) return land();

      for (const item of now.movers.keys()) styles.lend(item, { transform: "none", opacity: "1" });
      if (now.mark) styles.lend(now.mark.button, { "background-color": "transparent", "border-color": "transparent" });
      if (getComputedStyle(list).position === "static") styles.lend(list, { position: "relative" });
      styles.lend(list, { isolation: "isolate" });
      if (!now.layer.isConnected) list.append(now.layer);
      now.watcher.disconnect();
      Object.assign(now, { rests: places, hushed: before.hushed, watcher: watchList(list, [...places.keys()], land) });
      flight = now;
      for (const move of moves) move();
    },
    end() {
      seen = undefined;
      land();
    },
  };
}
