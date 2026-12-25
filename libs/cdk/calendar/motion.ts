// `attachCalendarMotion`: time is one strip and the calendar a window on it. The months before and after lie beside the visible one; an
// arrow, a key, a finger or the app moves the strip, always from where it is seen and with the speed it has.
// Spec: docs/design/specs/2026-12-24-calendars-design.md.
//
// - The visible month is the real one all the time: rows, focus and selection are the calendar's own. A month that is left goes on as a
//   picture made of its own rows (`inert`, without dates or ids); the one a finger pulls in is rendered when the finger asks for it, and its
//   rows become the real ones when the page changes. At rest there is one month and no inline style.
// - One number, how far the strip is from its place in px, drives everything: months, the edge under the last week and what lies below.
//   `transform` only, played by the browser. Where a painted box grows with the calendar (a card, a popover, a grid with an edge of its
//   own) the height has to change for real: then the height of the grid is animated, which is a layout in every frame.
// - Nothing about the look is known here: sizes, places and heights are read from the elements every time something starts to move, in
//   fractions of a px and in their own px (`motion-box.ts`). One page change reads once, in one layout: what a read has shown is kept and
//   used as a guess, and the next read tells whether it still holds (`measure`).
// - The grid has to be a box (`display: flex` or `block`), its body too; `<table>` layout cannot be cut or moved in Safari.
import { createRoot, effect, onCleanup, untrack } from "@rivetjs/reactivity";
import { attachDrag, clamp, directionOf, reducesMotion, springValue, type Gesture } from "../gestures/index.tsx";
import { highlightedRange, isEqualDuration, pageStart, viewFrom, type AnyCalendarState } from "../state/calendar.ts";
import { calendarNextPress, calendarPreviousPress, dropCalendarPress, nextDisabled, previousDisabled } from "./behaviour.tsx";
import { isFrame, lender, lookAround, roomBelow, UNANCHORED, type Around } from "./motion-around.ts";
import { boxIn, scaleOf } from "./motion-box.ts";
import { dayMark } from "./motion-mark.ts";
import { titles } from "./motion-title.ts";
import type { CalendarBand, CalendarMotion, MovingGrid } from "./motion-types.ts";

export type { AttachCalendarMotion, CalendarMotion, MovingGrid } from "./motion-types.ts";

export interface CalendarMotionOptions {
  /** Pages change at once and a finger does not move them. Read when something moves. */
  readonly isDisabled?: boolean;
  /** Months follow a finger. Read at every touch. @default true */
  readonly isSwipeable?: boolean;
  /** Titles that change with the month, inside the calendar. @default "h1, h2, h3, h4, h5, h6" */
  readonly titles?: string;
}

/** Critically damped, looks finished after 260 ms. */
const PACE = 24;
const SPRING = { stiffness: PACE * PACE, damping: 2 * PACE };
/** Faster than this, in px per second, a finger throws the month on. */
const FLICK = 250;
/** Past the last month the strip follows this much. */
const PULL = 0.3;
/** A touch on a strip that is further than this from its place is meant for the strip, not for a day. */
const NEAR = 0.2;

/** A month beside the visible one. */
interface Pane {
  /** Its place on the strip of its grid: -1 before, 1 after. */
  at: number;
  element: HTMLElement;
  rows: HTMLElement[];
  /** Height of its grid with this month in it. */
  whole: number;
  /** Its first date. */
  key: string;
  /** Rendered for a finger, not used yet. */
  dispose?: () => void;
}

interface Grid {
  source: MovingGrid;
  /** Read when something starts to move: they are gone from the source when the calendar goes. */
  body: HTMLElement;
  table: HTMLElement;
  key: string | undefined;
  panes: Pane[];
  /** Where the body lies in the grid, and the height of the grid with the month that is in it. */
  seat: string;
  height: number;
  whole: number;
  /** Its own space below, how it lays out, and whether it has an edge to be seen. */
  margin: number;
  display: string;
  isFramed: boolean;
  isStatic: boolean | undefined;
  /** Where it stops cutting in a row, `undefined`: the calendar does that. */
  cut: string | undefined;
  /** Heights of the grid by heights of a month. Kept from page to page. */
  rooms: Map<number, number>;
}

interface Shape {
  /** Grids side by side show one strip, others one each. */
  isRow: boolean;
  /** Way from one month to the next, in px. */
  step: number;
  direction: 1 | -1;
  /** How much larger the calendar is seen than it is laid out (`zoom`, `scale` around it). */
  scale: number;
  /** The tallest grid in play. `0`: all are equally tall. */
  tall: number;
  /** The real height changes along. */
  isReal: boolean;
  /** Grids with an edge of their own: each has its own height, also side by side. */
  isFramed: boolean;
  movers: Around["movers"] | undefined;
  /** The calendar itself scrolls sideways when nothing moves. */
  isScroller: boolean;
}

interface Change {
  asked: Set<Grid>;
  before: { key: string; rows: HTMLElement[] }[];
  canMove: boolean;
}

/** Without the noise of fractions, so that the same place reads the same. */
const px = (value: number): string => `${+value.toFixed(3)}px`;
const signOf = (value: number): 1 | -1 => (value < 0 ? -1 : 1);

/** Something around the calendar moves sideways itself. */
function isTaken(table: HTMLElement): boolean {
  for (let element: HTMLElement | null = table; element; element = element.parentElement) {
    if (element.matches("[data-draggable=true][data-orientation=horizontal], [data-card-deck], [data-swipe-actions], [data-swipe-reply]")) return true;
    if (element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX)) return true;
  }
  return false;
}

/** `band`: what moves a chosen range (`@rivetjs/cdk/range-calendar/motion`). */
export function attachCalendarMotion(state: AnyCalendarState, options: CalendarMotionOptions = {}, band?: CalendarBand): CalendarMotion {
  const all: Grid[] = [];
  const mark = dayMark();
  let grids: Grid[] = [];
  let shape: Shape | undefined;
  let change: Change | undefined;
  /** A finger lies on the strip. */
  let held: { isFar: boolean } | undefined;
  let drag: { from: number } | undefined;
  /** Speed of the finger that turned the page. */
  let thrown: number | undefined;
  let gestures = new Map<HTMLElement, Gesture>();
  let chosen: HTMLElement[] = [];
  let isGone = false;
  /** How much was visible at the last change. */
  let shown = untrack(() => state.visibleDuration);
  /** The page turned and the days of the new one were not looked at yet. */
  let isTurned = false;
  /** Somebody has looked at the days once. */
  let isNoted = false;
  const { lend, giveBack, own } = lender();
  /** Kept from page to page, as long as the calendar lies as it did: `sign`, and its place on the page by height. */
  let sign = "";
  let around: Around | undefined;
  let tops = new Map<number, number>();

  const root = (): HTMLElement | null => {
    for (const grid of all) {
      const found = grid.source.body()?.closest<HTMLElement>("[data-rv-calendar]");
      if (found) return found;
    }
    return document.querySelector<HTMLElement>(`[data-rv-calendar="${state.id}"]`);
  };
  const title = titles(root, options.titles ?? "h1, h2, h3, h4, h5, h6");
  const isMode = (): boolean => !options.isDisabled && typeof Element.prototype.animate === "function" && typeof DOMMatrixReadOnly === "function";
  const here = (): Grid[] =>
    all.filter((grid) => {
      const body = grid.source.body();
      if (!body?.isConnected) return false;
      grid.body = body;
      grid.table = body.parentElement!;
      return true;
    });

  const endMarks = (): void => {
    mark.end();
    band?.end();
  };
  /* ---- The strip. */
  const last = (): number => (shape!.isRow ? grids.length - 1 : 0);
  /** Height of the month at a place, seen from one grid. */
  const heightAt = (grid: Grid, place: number): number | undefined => {
    const end = last();
    if (place >= 0 && place <= end) return shape!.isRow ? grids[place]!.whole : grid.whole;
    const host = shape!.isRow ? grids[place < 0 ? 0 : end]! : grid;
    return host.panes.find((pane) => pane.at === (place < 0 ? place : place - end))?.whole;
  };
  /** Height of the picture when it starts at a place. */
  const viewAt = (grid: Grid, place: number): number => {
    if (shape!.isFramed) {
      const i = shape!.isRow ? grids.indexOf(grid) : 0;
      return heightAt(grid, place + i) ?? heightAt(grid, i)!;
    }
    let height = 0;
    for (let i = 0; i <= last(); i++) height = Math.max(height, heightAt(grid, place + i) ?? heightAt(grid, i)!);
    return height;
  };
  const heightNow = (grid: Grid, value: number): number => {
    const place = value / shape!.step;
    const from = Math.floor(place);
    const height = viewAt(grid, from);
    return height + (viewAt(grid, from + 1) - height) * (place - from);
  };
  const isTable = (element: Element): boolean => grids.some((grid) => grid.table === element);
  const tallest = (): number => Math.max(...grids.map((grid) => grid.whole));
  type Styles = Record<string, string | number>;
  const pose = (value: number): [HTMLElement, Styles][] => {
    if (!shape) return [];
    const { step, direction, tall, isReal, movers } = shape;
    const out: [HTMLElement, Styles][] = [];
    const way = tall && movers ? heightNow(grids[0]!, value) - tallest() : 0;
    for (const grid of grids) {
      const height = tall ? heightNow(grid, value) : 0;
      // Either the whole grid goes up and what it holds stays, or its height changes.
      const up = isReal ? 0 : tall - height;
      const at = (place: number): Styles => ({ transform: `translate(${direction * (place * step - value)}px, ${up}px)` });
      out.push([grid.body, at(0)]);
      for (const pane of grid.panes) out.push([pane.element, at(pane.at)]);
      if (!tall) continue;
      const table = grid.table;
      if (isReal) {
        out.push([table, { height: `${height}px` }]);
        continue;
      }
      out.push([table, { transform: `translateY(${way * (movers?.get(table) ?? 0) - up}px)` }]);
      for (const other of table.children)
        if (other !== grid.body && !grid.panes.some((pane) => pane.element === other)) out.push([other as HTMLElement, { transform: `translateY(${up}px)` }]);
    }
    if (movers && tall) for (const [element, rate] of movers) if (!isTable(element)) out.push([element, { transform: `translateY(${way * rate}px)` }]);
    return out;
  };
  const strip = springValue(0, { pose });

  const drop = (pane: Pane): void => {
    pane.element.remove();
    pane.dispose?.();
  };
  /** At rest: one month, nothing of ours left. */
  const rest = (): void => {
    for (const grid of all) {
      grid.panes.forEach(drop);
      grid.panes = [];
    }
    giveBack();
    shape = undefined;
    held = drag = undefined;
  };
  const settle = (velocity = strip.velocity()): void => {
    // No faster than what stops in its place: past it there may be no month to show.
    const limit = PACE * Math.abs(strip.get());
    strip.to(0, { ...SPRING, velocity: clamp(velocity, -limit, limit), onRest: rest });
  };

  /** Height of a grid with a month of another height in it: asked, because a grid may have a height of its own. */
  const roomFor = (grid: Grid, height: number): number => {
    if (Math.abs(height - grid.height) < 0.5) return grid.whole;
    const key = Math.round(height);
    let room = grid.rooms.get(key);
    if (room === undefined) {
      const { body, table } = grid;
      const were = [body.style.cssText, table.style.cssText];
      for (const [name, value] of own(table) ?? []) table.style.setProperty(name, value);
      body.style.cssText += `;flex:none;box-sizing:border-box;height:${height}px`;
      room = table.getBoundingClientRect().height / shape!.scale;
      [body.style.cssText, table.style.cssText] = were as [string, string];
      grid.rooms.set(key, room);
    }
    return room;
  };
  const heightOf = (element: HTMLElement): number => element.getBoundingClientRect().height / shape!.scale;

  /** Months beside the visible one lie in the grid. What is sure to be set anyway goes in before the read, not after: one layout less. */
  const stand = (): void => {
    for (const grid of grids) {
      grid.isStatic ??= getComputedStyle(grid.table).position === "static";
      lend(grid.table, { ...(grid.isStatic ? { position: "relative" } : {}), ...(grids.length > 1 ? {} : { "overflow-x": "clip" }) });
      lend(grid.body, { transform: "translate(0px, 0px)" });
    }
  };
  /** Reads the calendar as it lies there, and only reads. Nothing of ours may be on it but the month that is left. */
  const measure = (): void => {
    const box = root()!;
    const [first, second] = grids.map((grid) => grid.body);
    const way = second ? Math.abs(second.getBoundingClientRect().left - first!.getBoundingClientRect().left) : 0;
    const isRow = way > 1;
    const scale = scaleOf(first!);
    const direction = directionOf(first!);
    const step = (isRow ? way : first!.getBoundingClientRect().width) / scale;
    // Months are seen where grids are, not beside them. One grid cuts by itself. In a row a month crosses from grid to grid, so each cuts
    // where the row ends; where the calendar ends there too, it does it for all.
    const room = box.getBoundingClientRect();
    const places = isRow ? grids.map((grid) => grid.table.getBoundingClientRect()) : [];
    const left = Math.min(...places.map((place) => place.left));
    const right = Math.max(...places.map((place) => place.right));
    const isCut = isRow && (left - room.left > 1 || room.right - right > 1);
    grids.forEach((grid, i) => {
      const { x, y, width, height } = boxIn(grid.table, grid.body, scale);
      const style = getComputedStyle(grid.table);
      const place = places[i];
      grid.seat = `position:absolute;box-sizing:border-box;margin:0;left:${px(x)};top:${px(y)};right:auto;bottom:auto;width:${px(width)}`;
      grid.height = height;
      grid.whole = grid.table.getBoundingClientRect().height / scale;
      grid.margin = parseFloat(style.marginBottom) || 0;
      grid.display = style.display;
      grid.isFramed = isFrame(style);
      grid.cut = isCut ? `inset(-99px ${(place!.right - right) / scale}px -99px ${(left - place!.left) / scale}px)` : undefined;
    });
    shape = {
      isRow,
      step,
      direction,
      scale,
      tall: 0,
      isReal: false,
      isFramed: grids.some((grid) => grid.isFramed),
      movers: undefined,
      isScroller: isRow && /auto|scroll/.test(getComputedStyle(box).overflowX),
    };
    // What is known holds as long as everything lies where it did.
    const is = [px(step), direction, px(scale), ...grids.map((grid) => grid.seat)].join();
    const key = Math.round(tallest());
    const top = (room.top - document.body.getBoundingClientRect().top) / scale;
    const was = tops.get(key);
    if (is !== sign || (was !== undefined && Math.abs(was - top) > 0.5)) {
      around = undefined;
      tops = new Map();
    }
    for (const grid of all)
      if (
        is !== sign ||
        [...grid.rooms].some(([height, whole]) => Math.abs(whole - height - grid.whole + grid.height) > 1.5 && Math.abs(whole - grid.whole) > 1)
      )
        grid.rooms = new Map();
    for (const grid of grids) grid.rooms.set(Math.round(grid.height), grid.whole);
    sign = is;
    tops.set(key, top);
  };
  /** Gives the grids room for every month in play. */
  const lay = (): void => {
    const box = root()!;
    const heights = grids.flatMap((grid) => [grid.whole, ...grid.panes.map((pane) => pane.whole)]);
    const tall = Math.max(...heights);
    const now = tallest();
    const other = heights.find((height) => Math.abs(height - now) > 0.5);
    shape!.tall = heights.some((height) => Math.abs(height - tall) > 0.5) ? tall : 0;
    if (other !== undefined && !shape!.isFramed)
      around ??=
        grids.length > 1 && !shape!.isRow
          ? { movers: new Map(), cutters: new Map(), isReal: true }
          : lookAround(
              grids.map((grid) => grid.table),
              now,
              other,
              shape!.scale,
            );
    shape!.isReal = shape!.isFramed || !!around?.isReal;
    shape!.movers = shape!.isReal || !shape!.tall ? undefined : around?.movers;
    // A box that cuts and is not seen itself gets room for the tallest month at once: a layout at the start and one at the end.
    const cutters = shape!.movers && tall - now > 0.5 ? [...around!.cutters].map(([part, rate]) => [part, roomBelow(part, (tall - now) * rate)] as const) : [];
    for (const [part, room] of cutters) lend(part, room);
    if (shape!.isRow) lend(box, { "overflow-x": shape!.isScroller ? "hidden" : "clip" });
    for (const grid of grids) {
      const { body, table } = grid;
      lend(table, { ...(shape!.isRow ? {} : { "overflow-x": "clip" }), ...(grid.cut ? { "clip-path": grid.cut } : {}) });
      for (const pane of grid.panes) {
        pane.element.style.cssText = grid.seat;
        if (pane.element.parentElement !== table) table.append(pane.element);
      }
      if (!shape!.tall) continue;
      for (const other of table.children)
        if (other !== body && !grid.panes.some((pane) => pane.element === other)) lend(other as HTMLElement, { transform: "" });
      lend(table, {
        ...UNANCHORED,
        transform: "",
        "box-sizing": "border-box",
        height: `${tall}px`,
        ...(shape!.isReal ? {} : { "margin-bottom": `${grid.margin + grid.whole - tall}px` }),
        // Taller than what it holds, and that stays at the top.
        ...(grid.display.endsWith("flex") ? { "justify-content": "flex-start" } : { "align-content": "start" }),
        "overflow-x": shape!.isRow ? "visible" : "clip",
        "overflow-y": "clip",
      });
    }
    for (const element of shape!.movers?.keys() ?? []) lend(element, { transform: "" });
  };

  const paneOf = (grid: Grid, key: string, rows: HTMLElement[], at: number): Pane => {
    const element = grid.body.cloneNode(false) as HTMLElement;
    for (const name of ["id", "data-rk"]) element.removeAttribute(name);
    element.setAttribute("aria-hidden", "true");
    element.inert = true;
    for (const row of rows)
      for (const named of [row, ...row.querySelectorAll<HTMLElement>("[id], [data-date]")]) {
        named.removeAttribute("id");
        named.removeAttribute("data-date");
      }
    element.append(...rows);
    return { at, key, element, rows, whole: 0 };
  };

  /* ---- The calendar turns its page. Asked grid by grid, right before the rows of each are replaced. */
  const begin = (): void => {
    if (change) place();
    grids = here();
    const box = root();
    const first = grids[0]?.body;
    const duration = untrack(() => state.visibleDuration);
    // A week that becomes a month (`opening.ts`), a month chosen from others (`view-motion.ts`): they have a way of their own.
    const isPage = isEqualDuration(duration, shown) && !state.views?.isChanging;
    shown = duration;
    const canMove = !!box && !!first && isPage && isMode() && !document.hidden;
    endMarks();
    isTurned = true;
    change = {
      asked: new Set(),
      before: canMove ? grids.map((grid) => ({ key: grid.key!, rows: ([...grid.body.children] as HTMLElement[]).filter((row) => !row.inert) })) : [],
      canMove,
    };
    queueMicrotask(place);
  };

  /** The new rows are in: the old ones go beside them, and the strip sets off from where it was. */
  function place(): void {
    if (!change || isGone) return;
    const { before, canMove } = change;
    change = undefined;
    const speed = thrown ?? strip.velocity();
    const from = strip.get();
    thrown = undefined;
    strip.stop();
    queueMicrotask(noteChosen);
    // Later dates come from below, earlier ones from above, as numbers do.
    const isBack = before.some((each, i) => grids[i]!.key! < each.key);
    if (!canMove || reducesMotion() || grids.some((grid) => !grid.source.body()?.isConnected)) {
      strip.set(0);
      rest();
      title.change(isBack, isMode());
      if (canMove && reducesMotion()) for (const grid of grids) grid.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
      return;
    }
    giveBack();
    stand();
    // The month that is left goes in before anything is read, where the last one lay: one layout for both.
    const left = before.map((each, i) => {
      const grid = grids[i]!;
      const pane = paneOf(grid, each.key, each.rows, 0);
      pane.element.style.cssText = grid.seat || "position:absolute;box-sizing:border-box;margin:0;left:0;top:0;width:100%";
      grid.table.append(pane.element);
      return pane;
    });
    const guess = grids.map((grid) => grid.seat);
    measure();
    const { isRow, step } = shape!;
    if (!step || grids[0]!.body.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) {
      left.forEach(drop);
      strip.set(0);
      rest();
      return title.change(isBack, isMode());
    }
    title.read(shape!.scale);
    left.forEach((pane, i) => guess[i] !== grids[i]!.seat && (pane.element.style.cssText = grids[i]!.seat));
    const heights = left.map((pane) => heightOf(pane.element));
    left.forEach((pane, i) => (pane.whole = roomFor(grids[i]!, heights[i]!)));
    const count = isRow ? grids.length : 1;
    const keys = grids.map((grid) => grid.key!);
    const old = before.map((each) => each.key);
    let shift = signOf(keys[0]! < old[0]! ? -1 : 1) * count;
    if (isRow) {
      const ahead = old.indexOf(keys[0]!);
      const back = keys.indexOf(old[0]!);
      if (ahead > 0) shift = ahead;
      else if (back > 0) shift = -back;
    }
    const start = from - shift * step;
    const low = Math.min(start / step, 0);
    const high = Math.max(start / step, 0) + count;
    const panes = grids.map((grid) => grid.panes);
    for (const grid of grids) grid.panes = [];
    const put = (pane: Pane, i: number, was: number): void => {
      const at = was - shift;
      // Seen on the way, and not a month that is back in its grid.
      if ((at >= 0 && at < count) || at <= low - 1 || at >= high) return drop(pane);
      const host = isRow ? (at < 0 ? 0 : count - 1) : i;
      pane.at = at < 0 ? at : at - count + 1;
      grids[host]!.panes.push(pane);
    };
    panes.forEach((list, i) => {
      for (const pane of list) put(pane, i, pane.at < 0 ? pane.at : pane.at + count - 1);
    });
    left.forEach((pane, i) => put(pane, i, isRow ? i : 0));
    lay();
    held = drag = undefined;
    strip.set(start);
    settle(speed);
    title.change(isBack, isMode());
  }

  /* ---- The finger. */
  const canTurn = (side: 1 | -1): boolean => !untrack(() => (side > 0 ? nextDisabled(state) : previousDisabled(state)));
  /** How many months the next page is away, and its first dates. */
  const pageAt = (side: 1 | -1): { shift: number; keys: string[]; start: ReturnType<typeof pageStart> } | undefined => {
    if (!canTurn(side)) return undefined;
    const start = pageStart(state, side);
    const keys = grids.map((grid) => grid.source.keyAt(start));
    const old = grids.map((grid) => grid.key!);
    if (keys[0] === old[0]) return undefined;
    const known = shape!.isRow ? (side > 0 ? old.indexOf(keys[0]!) : keys.indexOf(old[0]!)) : -1;
    return { shift: known > 0 ? known : shape!.isRow ? grids.length : 1, keys, start };
  };
  /** Renders the months a finger is about to pull in. */
  const ask = (side: 1 | -1): number => {
    const page = pageAt(side);
    if (!page) return 0;
    const { isRow } = shape!;
    const count = isRow ? grids.length : 1;
    let isNew = false;
    grids.forEach((grid, i) => {
      const at = (isRow ? i : 0) + side * page.shift;
      if (at >= 0 && at < count) return;
      const host = isRow ? grids[at < 0 ? 0 : count - 1]! : grid;
      const spot = at < 0 ? at : at - count + 1;
      const key = page.keys[i]!;
      const there = host.panes.find((pane) => pane.at === spot);
      if (there?.key === key) return;
      if (there) {
        // Left by a jump over many months: not the month that comes next.
        host.panes.splice(host.panes.indexOf(there), 1);
        drop(there);
      }
      const { rows, dispose } = grid.source.build(viewFrom(state, page.start), key);
      host.panes.push({ ...paneOfNew(host, key, rows, spot), dispose });
      isNew = true;
    });
    if (isNew) {
      for (const grid of grids) for (const pane of grid.panes) if (!pane.whole) pane.whole = roomFor(grid, heightOf(pane.element));
      lay();
    }
    return page.shift * shape!.step;
  };
  /** Its rows keep their dates: they may become the real ones. Nobody finds them before that. */
  const paneOfNew = (grid: Grid, key: string, rows: HTMLElement[], at: number): Pane => {
    const pane = paneOf(grid, key, [], at);
    pane.element.append(...rows);
    pane.rows = rows;
    pane.element.style.cssText = `${grid.seat};visibility:hidden`;
    grid.table.append(pane.element);
    return pane;
  };

  let isListening = false;
  const deafen = (): void => {
    if (!isListening) return;
    isListening = false;
    removeEventListener("pointerup", release);
    removeEventListener("pointercancel", release);
  };
  /** The finger that held the strip left without moving it. */
  function release(): void {
    deafen();
    if (held && !drag) {
      held = undefined;
      settle(0);
    }
  }
  const dragOf = (table: HTMLElement): Gesture =>
    attachDrag(table, {
      axis: "x",
      canStart(event) {
        if (event.pointerType === "mouse" || !isMode() || options.isSwipeable === false || change || shape?.isScroller || isTaken(table)) return false;
        if (strip.isMoving) {
          held = { isFar: Math.abs(strip.get()) > NEAR * shape!.step };
          strip.stop();
          isListening = true;
          addEventListener("pointerup", release);
          addEventListener("pointercancel", release);
        }
        return true;
      },
      // An end of a range is in the hand: the finger is for that.
      canDrag: () => state.mode !== "range" || !untrack(state.dragging),
      onStart() {
        dropCalendarPress(state);
        endMarks();
        held = undefined;
        if (!shape) {
          grids = here();
          stand();
          measure();
          lay();
        }
        drag = { from: strip.get() };
      },
      onMove({ x }) {
        if (!drag) return;
        const value = drag.from - (shape!.direction * x) / shape!.scale;
        const side = signOf(value);
        const end = ask(side);
        const way = Math.abs(value);
        strip.set(side * (way > end ? end + (way - end) * PULL : way));
      },
      onEnd({ vx, isCancelled }) {
        if (!drag) return;
        const velocity = (-shape!.direction * vx) / shape!.scale;
        const value = strip.get();
        // A quick swipe counts by what this finger did, however far the last month still has to go: several swipes, as many months. Thrown back
        // from a pull, the month that is there stays.
        const isFlick = Math.abs(vx) > FLICK;
        const side = signOf(isFlick ? velocity : value);
        const page = isCancelled || (!isFlick && !value) ? 0 : ask(side);
        const isOver = isFlick ? (value - drag.from) * side > 0 : Math.abs(value) > page / 2;
        drag = undefined;
        if (!page || !isOver) return settle(velocity);
        thrown = velocity;
        held = { isFar: true };
        (side > 0 ? calendarNextPress : calendarPreviousPress)(null, state);
        // The app may have kept the month (`focusedValue`).
        requestAnimationFrame(() => {
          if (!held || drag || change || strip.isMoving || isGone) return;
          thrown = held = undefined;
          settle(0);
        });
      },
    });
  const gestureOf = (grid: Grid): Gesture | undefined => {
    const body = grid.source.body();
    const table = body?.isConnected ? body.parentElement : null;
    if (!table) return undefined;
    let gesture = gestures.get(table);
    if (!gesture) gestures.set(table, (gesture = dragOf(table)));
    return gesture;
  };

  /* ---- The chosen day. */
  const CHOSEN = '[aria-selected="true"] > [data-date]:not([data-outside-month])';
  // A page from the server: its days are there before the grids are. The press that woke the calendar comes next.
  const bodies = (): HTMLElement[] =>
    all.length ? here().map((grid) => grid.body) : [...(root()?.querySelectorAll<HTMLElement>("tbody:not([inert]), [role=rowgroup]:not([inert])") ?? [])];
  const noteChosen = (): void => {
    if (isGone) return;
    isTurned = false;
    isNoted = here().length > 0 || root() !== null;
    if (band) band.note(bodies());
    else chosen = bodies().flatMap((body) => [...body.querySelectorAll<HTMLElement>(CHOSEN)]);
  };
  /** The weeks are moved by something else, and a mark on its way would not go along. */
  let isStill = false;
  const canGlide = (): boolean => !isStill && isMode() && !reducesMotion() && !document.hidden;
  const moveMark = (): void => {
    if (isGone) return;
    // With the page the range is there already, on both of them.
    if (band) return isTurned ? undefined : band.change(bodies(), canGlide());
    if (state.mode === "range") return;
    const before = chosen;
    noteChosen();
    const isHere = canGlide() && before.every((cell) => cell.isConnected);
    if (!isHere) return mark.end();
    const gone = before.filter((cell) => !chosen.includes(cell));
    const come = chosen.filter((cell) => !before.includes(cell));
    if (!gone.length && !come.length) return;
    if (chosen.some((cell) => !cell.offsetWidth)) return mark.end();
    const isOne = state.mode === "single" && state.selectionMode === "single";
    if (isOne && gone.length === 1 && come.length === 1 && gone[0]!.closest("table") === come[0]!.closest("table")) return mark.move(gone[0]!, come[0]!);
    if (isOne) mark.end();
    for (const cell of gone) mark.pop(cell, false);
    for (const cell of come) mark.pop(cell, true);
  };

  title.note();
  const { dispose } = createRoot((end) => {
    let isFirst = true;
    effect(() => {
      if (state.mode === "range") highlightedRange(state);
      else state.value();
      if (isFirst) isFirst = false;
      else queueMicrotask(moveMark);
    });
    return end;
  });
  noteChosen();
  queueMicrotask(() => {
    if (isGone) return;
    if (!isNoted) noteChosen();
    title.note();
    for (const grid of all) gestureOf(grid);
  });

  return {
    grid(source) {
      const grid = {
        source,
        key: undefined,
        panes: [],
        seat: "",
        height: 0,
        whole: 0,
        margin: 0,
        display: "",
        isFramed: false,
        isStatic: undefined,
        cut: undefined,
        rooms: new Map(),
      } as unknown as Grid;
      all.push(grid);
      return (key) => {
        const was = grid.key;
        if (was === undefined || was === key || isGone || !source.body()?.isConnected) {
          grid.key = key;
          return undefined;
        }
        if (!change || change.asked.has(grid)) begin();
        change!.asked.add(grid);
        grid.key = key;
        for (const each of all) {
          const ready = each.panes.find((pane) => pane.key === key && pane.dispose);
          if (!ready) continue;
          onCleanup(ready.dispose!);
          each.panes.splice(each.panes.indexOf(ready), 1);
          ready.element.remove();
          return ready.rows;
        }
        return undefined;
      };
    },
    press(event) {
      const table = (event.target as Element | null)?.closest?.("table, [role=grid]");
      const grid = here().find((each) => each.table === table);
      if (grid) gestureOf(grid)?.press(event);
      return !held?.isFar;
    },
    retitle(isBack) {
      const box = root();
      // The months are at it already, and with them their titles.
      if (!box || isGone || strip.isMoving || change || title.isChanging) return;
      if (isMode() && !document.hidden) title.read(scaleOf(box));
      title.change(isBack, isMode());
    },
    end() {
      endMarks();
      if (!shape || change) return;
      strip.set(0);
      rest();
    },
    still(is) {
      isStill = is;
      if (is) endMarks();
    },
    get isMoving() {
      return strip.isMoving || change !== undefined || held !== undefined || drag !== undefined;
    },
    destroy() {
      isGone = true;
      dispose();
      strip.stop();
      endMarks();
      title.destroy();
      for (const gesture of gestures.values()) gesture.destroy();
      gestures = new Map();
      deafen();
      rest();
    },
  };
}
