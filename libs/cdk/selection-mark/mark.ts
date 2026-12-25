// `selectionMark`: the mark of the chosen item on its way to another item. The words stand still: the mark is a window on a second copy of
// them in the look of a chosen item, so a word is dark exactly where the mark covers it.
// Spec: docs/design/specs/2026-12-24-tabs-pages-design.md.
//
// - At rest there is nothing of ours: the indicator inside the chosen item is the real one. Window and copies exist for one flight, at the
//   end of the list, `inert`, without names, keys, roles or ids.
// - A line (an indicator much lower than the item) glides alone: the words change their colour themselves.
// - A mark that is more than a flat box (a picture, a shadow, a filter) is the real one on its way, like the line.
// - Fonts, paddings, frames, corners, zoom are the app's: copies are laid out by the browser, places are read when something moves.
// - Items whose width changes with the choice (a label that shows up) move and grow on the same clock, the painted track around them too.
import { pairValue, reducesMotion, springValue, type PairValue, type Pose, type SpringValue } from "../gestures/index.tsx";
import { loan } from "./lend.ts";
import { isClear, lookOf, scaleOf } from "./look.ts";
import { CHOSEN, isShown, placesAlong, watchList, type Place } from "./places.ts";
import { movingWindow, type Axis, type Look, type MovingWindow } from "./window.ts";

export type { Axis } from "./window.ts";

export interface SelectionMarkOptions {
  /** The box the items are in. */
  readonly list: () => HTMLElement | null | undefined;
  /** Selector of an item. The chosen one has `data-selected="true"`. */
  readonly items: string;
  /** Selector of the indicator inside an item. `null`: there is none, the chosen item is painted itself. */
  readonly indicator: string | null;
  /** Read when something moves. @default "x" */
  readonly axis?: () => Axis;
}

export interface SelectionMark {
  readonly isMoving: boolean;
  /** Right before the choice changes: remembers what is to be seen now. */
  note(): void;
  /** Right after it changed: sets off to the item that is chosen now. */
  go(): void;
  /**
   * A finger holds the mark. `other` is the item it may go to. The result says how the mark looks at a share (0 to 1) of the way to it; whoever
   * asks writes or plays that. `undefined`: there is no mark to move.
   */
  hold(other: HTMLElement | null): ((share: number) => ReturnType<Pose>) | undefined;
  /** The share the mark is at while it is held. Read by `note`. */
  share(value: number): void;
  /** Puts the held mark somewhere, along the axis, from the start of the list. `isSoft`: it catches up instead of jumping, and so do the next ones until it is there. */
  put(from: number, to: number, isSoft?: boolean): void;
  /** Where the mark stands on every item that can be chosen, from the start of the list. Empty for a line. */
  places(): { item: HTMLElement; start: number; end: number }[];
  /** Everything is where it belongs, at once. */
  end(): void;
}

/** Critically damped, looks finished after 260 ms. */
const PACE = 24;
const SPRING = { stiffness: PACE * PACE, damping: 2 * PACE };
/** The front edge starts with this share of the speed the whole way needs. */
const LEAD = 0.45;
/** For a mark that catches up with a finger. */
const QUICK = { stiffness: 1600, damping: 80 };

/** What an item says about itself besides being chosen. */
const NAMES =
  /^(id|name|for|role|href|tabindex|value|type|autofocus|aria-(?!selected|checked|pressed).*|data-(key|key-type|collection|rk|text|testid|hovered|pressed|focused|focus-visible|nc))$/;

/** An item as it was. `words`: the middle of its words when there is nothing else in it, along the axis. */
type Spot = Place & { words?: number | undefined };
type Paint = Record<string, string>;

interface Seen {
  from: HTMLElement;
  mark: readonly [number, number];
  /** Where the list starts on the screen. */
  origin: number;
  /** Edges of the painted list and of every item, on the screen. */
  list: Place;
  items: Map<HTMLElement, Spot>;
  picture: HTMLElement;
  /** How the words of the items that are not chosen are painted. */
  paints: Map<HTMLElement, Paint>;
  /** Of an item that is painted itself. */
  own?: OwnLook | undefined;
}

/** `colour`: its background as the app wrote it, without what shines through. */
interface OwnLook {
  look: Look;
  colour: string;
}

interface Flight {
  list: HTMLElement;
  window: MovingWindow;
  spot: PairValue;
  /** The real indicator is on its way itself. */
  isReal: boolean;
  own?: OwnLook | undefined;
  watcher: { disconnect(): void };
  /** Items that move or grow on the way, and how much of the way is left. */
  flow?: SpringValue | undefined;
  grown: Map<HTMLElement, number>;
  track?: { window: MovingWindow; from: Place } | undefined;
}

const DISABLED = '[aria-disabled="true"], [data-disabled="true"], :disabled';
/** What words are painted with. None of it changes their size. */
const PAINT = ["color", "-webkit-text-fill-color", "text-shadow"];
/** What an item may owe to a rule that does not find its copy: one by role, id or parent. */
const TEXT = [
  ...PAINT,
  ..."font-family font-size font-weight font-style font-stretch font-feature-settings font-variation-settings font-variant-numeric".split(" "),
  ..."letter-spacing word-spacing line-height text-transform text-align text-indent text-decoration-line white-space direction".split(" "),
  ..."display flex-direction align-items justify-content column-gap row-gap".split(" "),
  ...["top", "right", "bottom", "left"].flatMap((side) => [`padding-${side}`, `border-${side}-width`, `border-${side}-style`]),
];

/** An item without anything that names it. */
export function pictureOf(item: HTMLElement, indicator: string | null): HTMLElement {
  const picture = item.cloneNode(true) as HTMLElement;
  if (indicator) for (const old of picture.querySelectorAll(indicator)) old.remove();
  for (const element of [picture, ...picture.querySelectorAll("*")])
    for (const name of element.getAttributeNames()) if (NAMES.test(name)) element.removeAttribute(name);
  picture.setAttribute("data-selected", "true");
  for (const name of ["aria-selected", "aria-checked", "aria-pressed"]) if (picture.hasAttribute(name)) picture.setAttribute(name, "true");
  return picture;
}

export function selectionMark(options: SelectionMarkOptions): SelectionMark {
  const { list: listOf, items: ITEM, indicator: INDICATOR } = options;
  const axisOf = (): Axis => options.axis?.() ?? "x";
  const styles = loan();
  let seen: Seen | undefined;
  let flight: Flight | undefined;
  let held: { from: readonly [number, number]; to: readonly [number, number]; share: number } | undefined;

  const itemsOf = (list: HTMLElement): HTMLElement[] => [...list.querySelectorAll<HTMLElement>(ITEM)].filter((item) => !item.closest("[data-selection-mark]"));
  const chosenOf = (list: HTMLElement): HTMLElement | undefined => itemsOf(list).find((item) => item.matches(CHOSEN));
  /** The item the mark is painted on. It may have stopped being the chosen one already. */
  const markedOf = (list: HTMLElement): HTMLElement | undefined => (INDICATOR ? itemsOf(list).find((item) => indicatorOf(item)) : chosenOf(list));
  const indicatorOf = (item: HTMLElement): HTMLElement | null => (INDICATOR ? item.querySelector<HTMLElement>(INDICATOR) : item);
  /** What the painted item looks like without a pointer or the focus on the next one. */
  const ownOf = (item: HTMLElement, list: HTMLElement): OwnLook | undefined => {
    const look = lookOf(item, list, true);
    const colour = getComputedStyle(item).backgroundColor;
    return look && (look.frame || !isClear(colour)) ? { look, colour } : undefined;
  };

  const { placeOf, intoList, snapOf } = placesAlong(axisOf, !options.indicator);
  const paintOf = (item: HTMLElement): Paint => {
    const style = getComputedStyle(item);
    return Object.fromEntries(PAINT.map((name) => [name, style.getPropertyValue(name)]));
  };
  /** The middle of the words of an item that has nothing else in it. */
  const wordsOf = (item: HTMLElement): number | undefined => {
    if ([...item.children].some((child) => !INDICATOR || !child.matches(INDICATOR))) return undefined;
    const texts = [...item.childNodes].filter((node) => node.nodeType === 3 && node.nodeValue!.trim());
    if (!texts.length) return undefined;
    const range = item.ownerDocument.createRange();
    range.setStartBefore(texts[0]!);
    range.setEndAfter(texts.at(-1)!);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    return axisOf() === "x" ? (left + right) / 2 : (top + bottom) / 2;
  };

  const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
  const seenAt = (): readonly [number, number] | undefined =>
    held ? [mix(held.from[0], held.to[0], held.share), mix(held.from[1], held.to[1], held.share)] : flight?.spot.get();

  /** The real items take over, without fading into the colours they have been covered with. */
  const land = (): void => {
    held = undefined;
    if (!flight) return;
    const { window, spot, watcher, flow, track, list, isReal, own } = flight;
    flight = undefined;
    spot.stop();
    flow?.stop();
    watcher.disconnect();
    if (!isReal) window.element.remove();
    track?.window.element.remove();
    const quiet = itemsOf(list).filter((item) => item.style.transition === "none");
    styles.giveBack();
    const before = quiet.map((item) => [item.style.transition, item.style.backgroundColor] as const);
    for (const item of quiet) item.style.transition = "none";
    // From the colour of the mark into the one it has under a pointer.
    if (own) for (const item of quiet) if (item.matches(CHOSEN)) item.style.backgroundColor = own.colour;
    for (const item of quiet) void getComputedStyle(item).color;
    quiet.forEach((item, i) => {
      item.style.transition = before[i]![0];
      if (own) item.style.backgroundColor = before[i]![1];
      if (!item.getAttribute("style")) item.removeAttribute("style");
    });
  };

  const watch = (list: HTMLElement): Flight["watcher"] => watchList(list, itemsOf(list), land);

  /** Window, copies and quiet words for a way between places in the list. */
  const build = (
    list: HTMLElement,
    to: HTMLElement,
    reach: readonly [number, number],
    picture?: { from: HTMLElement; element: HTMLElement; place: Place },
    was?: Paint,
    own?: OwnLook,
  ): boolean => {
    const indicator = indicatorOf(to);
    if (!indicator) return false;
    const into = intoList(list);
    const snap = snapOf(list);
    const mark = snap(into(placeOf(indicator)));
    const whole = into(placeOf(to));
    if (mark.bottom - mark.top < 0.5 || mark.end - mark.start < 0.5) return false;
    const isLine = mark.bottom - mark.top < (whole.bottom - whole.top) / 2;
    const axis = axisOf();
    const document = list.ownerDocument;
    const old = flight;
    // Not past the inside of the list: a scroller around it would have something to scroll to for the time of the flight.
    const inside = (axis === "x" ? list.clientWidth : list.clientHeight) - 1;
    const span = snap({ ...mark, start: Math.min(0, reach[0]), end: Math.max(inside, reach[1]) });
    const room = { start: span.start, size: span.end - span.start, top: mark.top, height: mark.bottom - mark.top };
    let flat = old ? undefined : lookOf(indicator, isLine ? undefined : list, !INDICATOR);
    if (!INDICATOR && !old) {
      // A button cannot leave its place: without a copy it changes where it is.
      if (!flat || !own) return false;
      flat = { ...own.look, radius: flat.radius };
    }
    const isReal = old ? old.isReal : !!INDICATOR && (!flat || (!flat.frame && isClear(getComputedStyle(indicator).backgroundColor)));
    const window = old?.window ?? (isReal ? itself(indicator, mark, axis, list) : movingWindow(document, axis, flat!));
    if (isReal) {
      // Under the words of the items it passes.
      const low = Math.min(...itemsOf(list).map((item) => (item === to ? Infinity : Number(getComputedStyle(item).zIndex) || 0)));
      styles.lend(list, { isolation: "isolate" });
      styles.lend(to, { "z-index": `${low - 1}` });
      if (!old) flight = { list, window, spot: pairValue(reach, { pose: window.pose, precision: () => 1 }), isReal, grown: new Map(), watcher: watch(list) };
      return true;
    }
    window.lay(room);
    window.element.style.zIndex = getComputedStyle(to).zIndex;
    window.element.setAttribute("data-selection-mark", "");
    if (getComputedStyle(list).position === "static") styles.lend(list, { position: "relative" });

    const items = itemsOf(list);
    const other = was ? undefined : items.find((item) => !item.matches(`${CHOSEN}, ${DISABLED}`));
    const plain = was ?? (other && paintOf(other));
    if (INDICATOR) styles.lend(indicator, { visibility: "hidden" });
    else
      styles.lend(to, { transition: "none", "background-color": "transparent", ...((old?.own ?? own)?.look.frame ? { "border-color": "transparent" } : {}) });
    if (!isLine) {
      styles.lend(to, { transition: "none" });
      const chosen = getComputedStyle(to);
      const own = new Map(TEXT.map((name) => [name, chosen.getPropertyValue(name)]));
      if (old) for (const name of PAINT) own.delete(name);
      if (plain) styles.lend(to, plain);
      if (picture) styles.lend(picture.from, { transition: "none" });
      const copies = items.flatMap((item) => {
        const isFrom = item === picture?.from && item !== to;
        const place = isFrom ? picture!.place : into(placeOf(item));
        // A neighbour that only touches the way is never covered.
        if (place.end < reach[0] + 0.5 || place.start > reach[1] - 0.5) return [];
        const copy = isFrom ? picture!.element : pictureOf(item, INDICATOR);
        const [left, top, width, height] =
          axis === "x"
            ? [place.start - room.start, place.top - room.top, place.end - place.start, place.bottom - place.top]
            : [place.top - room.top, place.start - room.start, place.bottom - place.top, place.end - place.start];
        copy.style.cssText = `position:absolute;box-sizing:border-box;margin:0;left:${left}px;top:${top}px;width:${width}px;height:${height}px;min-width:0;transition:none;animation:none;opacity:1;outline:0;box-shadow:none;z-index:auto${INDICATOR ? "" : ";background:none;border-color:transparent"}`;
        twins.set(item, copy);
        return [copy];
      });
      window.sheet.replaceChildren(...copies);
      if (!old) list.append(window.element);
      match(to, own);
    }
    if (!old) {
      if (isLine) list.append(window.element);
      const spot = pairValue(reach, { pose: window.pose, precision: () => 1 });
      flight = { list, window, spot, isReal, own, grown: new Map(), watcher: { disconnect() {} } };
    } else old.watcher.disconnect();
    flight!.watcher = watch(list);
    return true;
  };
  let twins = new Map<HTMLElement, HTMLElement>();
  /** What a rule by role, id or parent gives the chosen item and not its copy, goes to all copies. */
  const match = (to: HTMLElement, own: Map<string, string>): void => {
    const copy = twins.get(to);
    if (!copy) return;
    const look = getComputedStyle(copy);
    const lost = [...own.keys()].filter((name) => look.getPropertyValue(name) !== own.get(name));
    if (!lost.length) return;
    for (const [item, twin] of twins) {
      const style = getComputedStyle(item);
      const values = lost.map((name) => (item === to || PAINT.includes(name) ? own.get(name)! : style.getPropertyValue(name)));
      lost.forEach((name, i) => twin.style.setProperty(name, values[i]!));
    }
  };
  /** The indicator as it is, moved from the item it is in. Its size changes for real when items differ. */
  const itself = (indicator: HTMLElement, mark: Place, axis: Axis, list: HTMLElement): MovingWindow => {
    const into = intoList(list);
    const sizes = itemsOf(list).map((item) => into(placeOf(item)));
    const isSame = sizes.every(({ start, end }) => Math.abs(end - start - (sizes[0]!.end - sizes[0]!.start)) < 0.5);
    const [start, end, size] = axis === "x" ? ["left", "right", "width"] : ["top", "bottom", "height"];
    styles.lend(indicator, { transition: "none", translate: "0 0" });
    if (!isSame) {
      const at = getComputedStyle(indicator).getPropertyValue(start!);
      styles.lend(indicator, { "box-sizing": "border-box", [start!]: at, [end!]: "auto", [size!]: `${mark.end - mark.start}px` });
    }
    return {
      element: indicator,
      sheet: indicator,
      lay() {},
      pose: (from, to) => {
        const way = from - mark.start;
        return [[indicator, { translate: axis === "x" ? `${way}px 0` : `0 ${way}px`, ...(isSame ? {} : { [size!]: `${to - from}px` }) }]];
      },
    };
  };

  /** Items that got another place or width move there and grow, and the painted box around them with them. */
  const flow = (before: Seen): void => {
    const { list } = flight!;
    const isX = axisOf() === "x";
    const isBack = isX && getComputedStyle(list).direction === "rtl";
    const scale = scaleOf(list);
    /** `less`: how much of the way is behind it at the start. */
    const parts: { element: HTMLElement; way: number; less?: number }[] = [];
    const cuts: { item: HTMLElement; less: number }[] = [];
    let isWider = false;
    for (const item of itemsOf(list)) {
      const was = before.items.get(item);
      if (!was) continue;
      const now = placeOf(item);
      const less = (now.end - now.start - (was.end - was.start)) / scale;
      const words = Math.abs(less) > 0.5 && was.words !== undefined ? wordsOf(item) : undefined;
      const way = (words !== undefined ? was.words! - words : isBack ? was.end - now.end : was.start - now.start) / scale;
      isWider ||= words !== undefined;
      // Words that are not in an element of their own cannot be moved apart from the item.
      const isBare = [...item.childNodes].some((node) => node.nodeType === 3 && node.nodeValue!.trim());
      if (words === undefined && less > 0.5 && item.children.length && !isBare) cuts.push({ item, less });
      else if (Math.abs(way) < 0.5) continue;
      parts.push({ element: item, way });
      const twin = twins.get(item);
      if (twin && item !== before.from) parts.push({ element: twin, way });
      // It stands where the item was.
      else if (twin && words !== undefined) parts.push({ element: twin, way, less: way });
    }
    const box = placeOf(list);
    const paint = getComputedStyle(list);
    const isOther = Math.abs(box.start - before.list.start) > 0.5 || Math.abs(box.end - before.list.end) > 0.5;
    const flat = isOther ? lookOf(list) : undefined;
    const isTrack = !!flat && (!!flat.frame || !isClear(paint.backgroundColor));
    if (!parts.length && !cuts.length && !isTrack) return;
    // Places in the list are counted from inside its frame.
    const edge = parseFloat(isX ? paint.borderLeftWidth : paint.borderTopWidth);
    const place = (at: number): number => (at - box.start) / scale - edge;
    let track: MovingWindow | undefined;
    if (isTrack) {
      const [start, end] = [place(Math.min(box.start, before.list.start)), place(Math.max(box.end, before.list.end))];
      track = movingWindow(list.ownerDocument, axisOf(), flat);
      track.element.setAttribute("data-selection-mark", "");
      track.element.style.zIndex = "-1";
      track.lay({
        start,
        size: end - start,
        top: -parseFloat(isX ? paint.borderTopWidth : paint.borderLeftWidth),
        height: isX ? list.offsetHeight : list.offsetWidth,
      });
      styles.lend(list, {
        transition: "none",
        isolation: "isolate",
        "background-color": "transparent",
        ...(flat.frame ? { "border-color": "transparent" } : {}),
      });
      list.append(track.element);
    }
    const shift = (way: number) => ({ translate: isX ? `${way}px 0` : `0 ${way}px` });
    for (const { item } of cuts) {
      styles.lend(item, { translate: "", ...(isX ? { "overflow-x": "clip" } : { "overflow-y": "clip" }) });
      for (const child of item.children as Iterable<HTMLElement>)
        // `translate` does nothing to a word in a line.
        styles.lend(child, { translate: "", ...(getComputedStyle(child).display === "inline" ? { display: "inline-block" } : {}) });
    }
    for (const { element } of parts) if (!cuts.some(({ item }) => item === element)) styles.lend(element, { translate: "" });
    // A wider item whose words stand still reaches past the list at first.
    const across = isX ? "overflow-x" : "overflow-y";
    if (isWider && paint.getPropertyValue(across) === "visible") styles.lend(list, { [across]: "clip" });
    const side = isBack ? 1 : -1;
    const pose = (left: number): ReturnType<Pose> => [
      ...parts.map(({ element, way, less = 0 }) => {
        const cut = cuts.find(({ item }) => item === element);
        return [element, shift(way * left - less + (cut ? side * cut.less * left : 0))] as const;
      }),
      ...cuts.flatMap(({ item, less }) => [...item.children].map((child) => [child as HTMLElement, shift(-side * less * left)] as const)),
      ...(track ? track.pose(place(mix(box.start, before.list.start, left)), place(mix(box.end, before.list.end, left))) : []),
    ];
    const value = springValue(1, { pose, precision: 0.005 });
    value.set(1);
    flight!.flow = value;
    flight!.track = track && { window: track, from: before.list };
    flight!.grown = new Map(cuts.map(({ item, less }) => [item, less]));
    value.to(0, SPRING);
  };

  return {
    get isMoving() {
      return flight !== undefined;
    },
    places() {
      const list = listOf();
      const chosen = list && chosenOf(list);
      const indicator = chosen && indicatorOf(chosen);
      if (!list || !indicator) return [];
      const into = intoList(list);
      const snap = snapOf(list);
      const [mark, box] = [into(placeOf(indicator)), into(placeOf(chosen))].map(snap) as [Place, Place];
      if (mark.bottom - mark.top < (box.bottom - box.top) / 2) return [];
      return itemsOf(list).flatMap((item) => {
        if (item.matches(DISABLED)) return [];
        const place = snap(into(placeOf(item)));
        return [{ item, start: place.start + mark.start - box.start, end: place.end + mark.end - box.end }];
      });
    },
    note() {
      seen = undefined;
      const list = listOf();
      const from = list && isShown(list) ? markedOf(list) : undefined;
      const indicator = from && indicatorOf(from);
      if (!list || !from || !indicator) return;
      const into = intoList(list);
      const at = seenAt();
      const { start, end } = snapOf(list)(into(placeOf(indicator)));
      const left = flight?.flow?.get() ?? 0;
      const items = new Map<HTMLElement, Spot>();
      const isBack = axisOf() === "x" && getComputedStyle(list).direction === "rtl";
      for (const item of itemsOf(list)) {
        const place: Spot = { ...placeOf(item), words: wordsOf(item) };
        // Still growing: only a part of it is to be seen.
        const less = (flight?.grown.get(item) ?? 0) * left * scaleOf(list);
        if (less) isBack ? (place.end -= less) : (place.start += less);
        items.set(item, place);
      }
      const box = placeOf(list);
      const paints = new Map<HTMLElement, Paint>();
      for (const item of items.keys()) if (item !== from && !item.matches(CHOSEN)) paints.set(item, paintOf(item));
      const track = flight?.track?.from;
      const list0 = track ? { ...box, start: mix(box.start, track.start, left), end: mix(box.end, track.end, left) } : box;
      seen = {
        from,
        mark: at ?? [start, end],
        origin: box.start,
        list: list0,
        items,
        picture: pictureOf(from, INDICATOR),
        paints,
        own: INDICATOR ? undefined : (flight?.own ?? ownOf(from, list)),
      };
    },
    go() {
      const before = seen;
      seen = undefined;
      const list = listOf();
      const to = list ? chosenOf(list) : undefined;
      if (!list || !to || !before || before.from.closest("[data-selection-mark]") || !isShown(list) || reducesMotion() || (flight && flight.list !== list))
        return land();
      held = undefined;
      if (flight?.isReal) {
        flight.spot.stop();
        flight.watcher.disconnect();
        flight = undefined;
      }
      const wasMoving = flight?.spot.isMoving ?? false;
      flight?.flow?.stop();
      flight?.track?.window.element.remove();
      if (flight) flight.flow = flight.track = undefined;
      styles.giveBack();
      twins = new Map();
      const indicator = indicatorOf(to);
      if (!indicator) return land();
      const into = intoList(list);
      const target = snapOf(list)(into(placeOf(indicator)));
      const was = before.items.get(before.from)!;
      const spot = into(was);
      // Across the axis the old item stays on the list, wherever the list is now.
      const across = (before.list.top - placeOf(list).top) / scaleOf(list);
      spot.top -= across;
      spot.bottom -= across;
      // On another line of a list that wraps: there is no way along the axis.
      const now = into(placeOf(before.from));
      if (before.from.isConnected && Math.abs(now.top - into(placeOf(to)).top) > 1) return land();
      // The list may have got another place itself.
      const moved = (before.origin - placeOf(list).start) / scaleOf(list);
      const from = [before.mark[0] + moved, before.mark[1] + moved] as const;
      const reach = [Math.min(from[0], target.start), Math.max(from[1], target.end)] as const;
      if (
        !build(
          list,
          to,
          reach,
          before.from === to ? undefined : { from: before.from, element: before.picture, place: spot },
          before.from === to ? undefined : before.paints.get(to),
          before.own,
        )
      )
        return land();
      const { spot: value } = flight!;
      const way = [target.start - from[0], target.end - from[1]] as const;
      const front = way[0] + way[1] > 0 ? 1 : 0;
      const isSame = wasMoving && Math.abs(moved) < 0.5;
      if (!isSame) value.set(...from);
      const lead: [number, number] = [0, 0];
      lead[front] = way[front]! * PACE * LEAD;
      flow(before);
      value.to([target.start, target.end], { ...SPRING, ...(isSame ? {} : { velocity: lead }), onRest: land });
    },
    hold(other) {
      const list = listOf();
      const chosen = list && isShown(list) && !reducesMotion() ? chosenOf(list) : undefined;
      const indicator = chosen && indicatorOf(chosen);
      if (!list || !indicator) return undefined;
      const into = intoList(list);
      const snap = snapOf(list);
      const inset = snap(into(placeOf(indicator)));
      const box = snap(into(placeOf(chosen)));
      const from = [inset.start, inset.end] as const;
      const there = other ? snap(into(placeOf(other))) : box;
      const to = [there.start + inset.start - box.start, there.end + inset.end - box.end] as const;
      const reach = other ? ([Math.min(from[0], to[0]), Math.max(from[1], to[1])] as const) : ([-Infinity, Infinity] as const);
      const at = seenAt() ?? from;
      flight?.spot.stop();
      const all = [0, axisOf() === "x" ? list.offsetWidth : list.offsetHeight] as const;
      if (!build(list, chosen, other ? reach : all)) return undefined;
      const { window, spot } = flight!;
      spot.set(...at);
      if (!other) return () => window.pose(...spot.get());
      held = { from, to, share: held?.share ?? 0 };
      const way = held;
      return (share) => window.pose(mix(way.from[0], way.to[0], share), mix(way.from[1], way.to[1], share));
    },
    share(value) {
      if (held) held.share = value;
    },
    put(from, to, isSoft) {
      if (!flight) return;
      if (isSoft || flight.spot.isMoving) flight.spot.to([from, to], QUICK);
      else flight.spot.set(from, to);
    },
    end() {
      seen = undefined;
      land();
    },
  };
}
