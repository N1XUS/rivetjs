// The band of a chosen range and the marks at its two ends, on their way to other days. The numbers stand still.
//
// - One band per week: two windows inside each other over a third element that stands still. The outer one ends where the band ends, the inner
//   one begins where it begins, so both ends move by a transform alone. What they show are empty copies of the days in the look of a day in
//   the middle of a range. They lie under the days, and the days show no band of their own meanwhile.
// - A mark is an empty copy of the first or the last day; over it lies a window of the same outline on a copy of the numbers in the look of
//   such a day, pushed back by the same way. So a number is light exactly where the mark covers it.
// - The end a person moves is `b`, the other one `a`. A week fills from the side `a` is on and empties to the side the range goes to. An
//   end that goes to another month leaves over the last day of this one and comes in over the first day of the other.
// - Two days beside each other are one thing where their look says so (`data-selection-pair`): a second ground over the band, in the colour
//   such a day has there. How much of it is seen follows from how far apart the ends are at that moment: all of it at about one day, nothing from two on.
// - Nothing about the look is known: which part of a day holds the band and which one the mark is found out from the copies, sizes and
//   places are read. Weeks and marks that stay as they are, are left alone. At rest nothing of this is there.
// - Days in play carry `data-mark-away`; `aria-selected` around them says the truth all the time.
import { untrack } from "@rivetjs/reactivity";
import { clamp, directionOf, pairValue, springValue, type PairValue, type SpringValue } from "../gestures/index.tsx";
import { cellKey } from "../calendar/behaviour.tsx";
import { boxIn, scaleOf, type Box } from "../calendar/motion-box.ts";
import type { CalendarBand } from "../calendar/motion-types.ts";
import { highlightedRange, type AnyCalendarState } from "../state/calendar.ts";

/** Critically damped, looks finished after 170 ms. */
const PACE = { stiffness: 1156, damping: 68 };
/** Two ends are one a fifth of a day before they are beside each other: the last pixels of a spring take as long as all others. */
const MELT = 1.25;
/** A part inside a day that covers this much of it belongs to its look, not to what it says. */
const SKIN = 0.6;
/** What a day says about itself besides being chosen. */
const OWN = [
  "id",
  "data-date",
  "data-rk",
  "data-today",
  "data-hovered",
  "data-pressed",
  "data-focused",
  "data-focus-visible",
  "data-mark-away",
  "data-disabled",
  "data-unavailable",
  "data-selection-pair",
  "tabindex",
];
const PAIR = "data-selection-pair";
const START = "data-selection-start";
const END = "data-selection-end";
const PLAIN = { background: "none", "border-color": "transparent", "box-shadow": "none" };
/** What still changes in its own time while the colours of a day change at once. */
const SLOW = { "transition-property": "opacity, scale, transform" };

interface Range {
  /** First and last day, as keys. */
  start: string;
  end: string;
  /** The end that stays, and the one that moves. */
  a: string;
  b: string;
}

interface Day {
  cell: HTMLElement;
  key: string;
  box: Box;
  /** From the side weeks begin at. */
  left: number;
  right: number;
  isOutside: boolean;
}

interface Week {
  days: Day[];
  /** Those of this month. */
  own: Day[];
  band?: PairValue | undefined;
  /** Where the band began when it left this week. The ends are in another one, whatever the width of what is left here. */
  leaves?: number | undefined;
  /** What the band shows of each day. */
  skins?: Map<Day, HTMLElement[]>;
}

interface Mark {
  part: HTMLElement;
  look: HTMLElement;
  lens: HTMLElement;
  sheet: HTMLElement;
  copies: Set<HTMLElement>;
  shellOf: (around: Element) => HTMLElement;
  place: PairValue;
  size: SpringValue;
  to: Box;
}

/** What was found out about the look of the days. */
interface Look {
  /** The way from a day to the parts that belong to its look, by the index of each child. */
  path: number[];
  /** Which of them holds the band, and which one the mark. `-1`: none does. */
  track: number;
  cap: number;
  /** The first and the last day show a piece of the band, too. */
  isUnder: boolean;
  /** Where each part lies in the one around it, and the band and the mark in the day. */
  inner: Box[];
  trackBox: Box;
  capBox: Box;
  /** What a first and a last day leave free of the band on their left and right (`background-clip`). */
  free: [left: number, right: number];
  /** Corners of the band where the range begins and ends, left and right. */
  corners: [left: Record<string, string>, right: Record<string, string>];
  /** Outline of a mark. `undefined`: the first and the last day have different ones. */
  outline: Record<string, string> | undefined;
  /** What a day gives away while the band runs: all of `PLAIN`, but for a border or a shadow that a day has without a range, too. */
  gives: Record<string, string>;
  /** What two neighbours fill the band with. `undefined`: nothing else than a longer range. */
  pair: { backgroundColor: string; backgroundImage: string } | undefined;
  /** Days keep a border or a shadow of their own meanwhile: it shows which corners they have. */
  isEdged: boolean;
  /** Every day has a ground of its own under the band. */
  isGround: boolean;
  /** How far a whole copy of a day has its first part from where the day has it: margins that collapse through a day do not in a copy. */
  drift: Pick<Box, "x" | "y"> | undefined;
  /** Parts that say on their own that they are chosen. */
  isNamed: boolean[];
}

interface Flight {
  body: HTMLElement;
  direction: 1 | -1;
  /** Width of the body. */
  width: number;
  weeks: Week[];
  look: Look;
  /** Holds the bands. */
  under: HTMLElement;
  marks: { a?: Mark | undefined; b?: Mark | undefined };
}

type Side = "a" | "b";
const SIDES: readonly Side[] = ["a", "b"];

const seatOf = ({ x, y, width, height }: Box): string =>
  `position:absolute;box-sizing:border-box;left:${x}px;top:${y}px;right:auto;bottom:auto;width:${width}px;height:${height}px;min-width:0;min-height:0;max-width:none;max-height:none;margin:0;transition:none;transform:none;translate:none;scale:none;animation:none;`;
const HERE = "position:absolute;left:0;top:0;";
const strip = (element: Element): void => {
  for (const name of OWN) element.removeAttribute(name);
};
const partAt = (cell: HTMLElement, path: readonly number[], depth: number): HTMLElement | undefined => {
  let part: Element | undefined = cell;
  for (let i = 0; i < depth && part; i++) part = part.children[path[i]!];
  return part instanceof HTMLElement ? part : undefined;
};
const isFilled = (style: CSSStyleDeclaration): boolean => !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor) || style.backgroundImage !== "none";
/** Something of it can be seen without any text in it. */
const isSeen = (style: CSSStyleDeclaration): boolean =>
  isFilled(style) || style.boxShadow !== "none" || (parseFloat(style.borderTopWidth) > 0 && !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.borderTopColor));
/** A corner in px, further in by `free`: a share of a day would be a share of a whole week in the window of a band. */
const inPx = (corner: string, { width, height }: Box, free: number): string => {
  const [x, y = x] = corner.split(" ") as [string, string?];
  const px = (value: string, size: number): number => (value.endsWith("%") ? (parseFloat(value) / 100) * size : parseFloat(value));
  return `${Math.max(0, px(x, width) - free)}px ${px(y!, height)}px`;
};
/** How far inside its own box an element paints its background, left and right. */
const freeOf = (style: CSSStyleDeclaration): [number, number] => {
  const clip = style.backgroundClip;
  const side = (name: "Left" | "Right"): number =>
    clip === "border-box" ? 0 : parseFloat(style[`border${name}Width`]) + (clip === "content-box" ? parseFloat(style[`padding${name}`]) : 0);
  return [side("Left") || 0, side("Right") || 0];
};
const paintOf = (style: CSSStyleDeclaration): string => `${style.backgroundColor} ${style.backgroundImage}`;
const isSame = (a: Range | undefined, b: Range | undefined): boolean => a === b || (!!a && !!b && a.a === b.a && a.b === b.b);
/** `role=gridcell` around a day. */
const seatAround = (cell: HTMLElement): Element | null => cell.closest("td, [role=gridcell]");

export function rangeBand(state: AnyCalendarState): CalendarBand {
  let last: Range | undefined;
  /** Days that were chosen the last time somebody looked. */
  let chosen = new Set<HTMLElement>();
  const flights = new Map<HTMLElement, Flight>();
  /** Inline styles that were there before. */
  const own = new Map<HTMLElement, Map<string, string>>();
  /** Days without the attributes of a first or a last day, and the parts that lost theirs. */
  const bare = new Map<HTMLElement, HTMLElement[]>();
  /** Corners a first or a last day keeps although it does not say that it is one, on the part that shows them. */
  const edges = new Map<HTMLElement, HTMLElement>();

  const lend = (element: HTMLElement, styles: Record<string, string>): void => {
    let before = own.get(element);
    if (!before) own.set(element, (before = new Map()));
    for (const [name, value] of Object.entries(styles)) {
      if (!before.has(name)) before.set(name, element.style.getPropertyValue(name));
      element.style.setProperty(name, value);
    }
  };
  const giveBack = (element: HTMLElement, names?: readonly string[]): void => {
    const before = own.get(element);
    if (!before) return;
    for (const [name, value] of before) {
      if (names && !names.includes(name)) continue;
      element.style.setProperty(name, value);
      before.delete(name);
    }
    if (before.size) return;
    own.delete(element);
    if (!element.getAttribute("style")) element.removeAttribute("style");
  };

  /** The range as it is seen. Which end moves: the one that is not where it was, or not where the selection began. */
  const read = (): Range | undefined =>
    untrack(() => {
      const range = highlightedRange(state);
      if (!range) return undefined;
      const [start, end] = [cellKey(range.start), cellKey(range.end)];
      const anchor = state.mode === "range" ? state.anchor() : null;
      const turned = { start, end, a: end, b: start };
      const straight = { start, end, a: start, b: end };
      if (anchor) return start === end || anchor.startsWith(start) ? straight : turned;
      return last && last.b < last.a ? turned : straight;
    });

  /* ---- Days. */
  const cellsOf = (body: HTMLElement): HTMLElement[] => [...body.querySelectorAll<HTMLElement>("[data-date]")];
  const isOutside = (cell: HTMLElement): boolean => cell.hasAttribute("data-outside-month");
  const weeksOf = (body: HTMLElement, scale: number, direction: 1 | -1, width: number): Week[] => {
    const weeks: Week[] = [];
    let middle = -Infinity;
    for (const cell of cellsOf(body)) {
      const box = boxIn(body, cell, scale);
      if (!box.width) continue;
      const left = direction > 0 ? box.x : width - box.x - box.width;
      const day: Day = { cell, key: cell.getAttribute("data-date")!, box, left, right: left + box.width, isOutside: isOutside(cell) };
      const y = box.y + box.height / 2;
      if (!weeks.length || Math.abs(y - middle) > box.height / 2) weeks.push({ days: [], own: [] });
      middle = y;
      const week = weeks.at(-1)!;
      week.days.push(day);
      if (!day.isOutside) week.own.push(day);
    }
    return weeks;
  };

  /* ---- Copies: the element without anything that names it, in empty copies of what is around it. Those have no box of their own. */
  const shellsIn = (body: HTMLElement, sheet: HTMLElement): ((around: Element) => HTMLElement) => {
    const shells = new Map<Element, HTMLElement>([[body, sheet]]);
    const shellOf = (around: Element): HTMLElement => {
      const known = shells.get(around);
      if (known) return known;
      const parent = shellOf(around.parentElement!);
      // Its neighbours go along: corners hang on who stands beside a day.
      for (const child of around.parentElement === body ? [around] : around.parentElement!.children) {
        const shell = child.cloneNode(false) as HTMLElement;
        strip(shell);
        shell.style.setProperty("display", "contents", "important");
        parent.append(shell);
        shells.set(child, shell);
      }
      return shells.get(around)!;
    };
    return shellOf;
  };
  /** The parts of a day that make its look, without what it says. */
  const skinOf = (cell: HTMLElement, box: Box, path: readonly number[], inner: readonly Box[], isNamed: readonly boolean[]): HTMLElement[] => {
    const parts: HTMLElement[] = [];
    for (let depth = 0; depth <= path.length; depth++) {
      const part = partAt(cell, path, depth);
      if (!part) break;
      const copy = part.cloneNode(false) as HTMLElement;
      strip(copy);
      // As it was before it gave its band away.
      for (const [name, value] of own.get(part) ?? []) copy.style.setProperty(name, value);
      if (depth) {
        copy.removeAttribute("data-selected");
        if (isNamed[depth]) copy.dataset.selected = "true";
        copy.style.cssText += `;${seatOf(inner[depth]!)}`;
        parts.at(-1)!.append(copy);
      } else {
        copy.removeAttribute("data-outside-month");
        copy.dataset.selected = "true";
        copy.style.cssText += `;${seatOf(box)}`;
      }
      parts.push(copy);
    }
    return parts;
  };
  const name = (cell: HTMLElement, isStart: boolean, isEnd: boolean): void => {
    for (const [attribute, is] of [
      [START, isStart],
      [END, isEnd],
    ] as const)
      if (is) cell.setAttribute(attribute, "true");
      else cell.removeAttribute(attribute);
  };
  const isNamedIn = (cell: HTMLElement, path: readonly number[]): boolean[] =>
    [...path, 0].map((_, depth) => depth > 0 && !!partAt(cell, path, depth)?.hasAttribute("data-selected"));

  /** Three copies tell how a day of this calendar looks in the middle of a range, at its end, and as a range of one day. */
  const study = (body: HTMLElement, day: Day, end: HTMLElement | undefined): Look => {
    const { cell, box } = day;
    const path: number[] = [];
    for (let part: Element = cell; path.length < 4;) {
      const around = part.getBoundingClientRect();
      const i = [...part.children].findIndex((child) => {
        const { width, height } = child.getBoundingClientRect();
        return child instanceof HTMLElement && width > SKIN * around.width && height > SKIN * around.height;
      });
      if (i < 0) break;
      path.push(i);
      part = part.children[i]!;
    }
    const isNamed = end ? isNamedIn(end, path) : [];
    const whole = { x: 0, y: 0, width: box.width, height: box.height };
    const inner = [whole, ...path.map((_, i) => boxIn(partAt(cell, path, i)!, partAt(cell, path, i + 1)!))];
    const sheet = body.ownerDocument.createElement("div");
    sheet.style.cssText = `${HERE}visibility:hidden`;
    const shell = shellsIn(body, sheet)(cell.parentElement!);
    const seat = seatAround(cell) ? shell : undefined;
    seat?.removeAttribute("aria-disabled");
    const [middle, alone, first, plain, paired] = [[], isNamed, isNamed, [], isNamed].map((named) => skinOf(cell, box, path, inner, named)) as [
      HTMLElement[],
      HTMLElement[],
      HTMLElement[],
      HTMLElement[],
      HTMLElement[],
    ];
    name(middle[0]!, false, false);
    name(alone[0]!, true, true);
    name(first[0]!, true, false);
    name(paired[0]!, true, false);
    paired[0]!.setAttribute(PAIR, "true");
    name(plain[0]!, false, false);
    plain[0]!.removeAttribute("data-selected");
    // One after the other in the same place: who stands beside whom counts.
    const looks = [middle, alone, first, plain, paired].map((parts) => {
      shell.replaceChildren(parts[0]!);
      if (parts === plain) seat?.removeAttribute("aria-selected");
      else seat?.setAttribute("aria-selected", "true");
      if (!sheet.isConnected) body.append(sheet);
      return parts.map((part) => {
        const style = getComputedStyle(part);
        const { borderTopLeftRadius, borderBottomLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderRadius, clipPath } = style;
        return {
          outline: { borderRadius, clipPath },
          isSeen: isSeen(style),
          isFilled: isFilled(style),
          border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
          shadow: style.boxShadow,
          paint: paintOf(style),
          ground: { backgroundColor: style.backgroundColor, backgroundImage: style.backgroundImage },
          free: freeOf(style),
          corners: [
            { borderTopLeftRadius, borderBottomLeftRadius },
            { borderTopRightRadius, borderBottomRightRadius },
          ] as Look["corners"],
        };
      });
    });
    let drift: Look["drift"];
    // The copies above have no margins any more: the day itself says whether it has any.
    if (path.length && parseFloat(getComputedStyle(partAt(cell, path, 1)!).marginTop)) {
      const copy = cell.cloneNode(true) as HTMLElement;
      strip(copy);
      copy.style.cssText += `;${seatOf(box)}`;
      shell.replaceChildren(copy);
      const { x, y } = boxIn(copy, partAt(copy, path, 1)!);
      drift = { x: inner[1]!.x - x, y: inner[1]!.y - y };
    }
    sheet.remove();
    const track = looks[0]!.findIndex((part) => part.isSeen);
    const isUnder = track >= 0 && looks[2]![track]!.paint === looks[0]![track]!.paint;
    const cap = looks[2]!.findIndex((part, i) => part.isSeen && !(isUnder && i === track));
    const joined = isUnder ? looks[4]![track]! : undefined;
    const boxOf = (depth: number): Box => ({
      ...inner[Math.max(depth, 0)]!,
      x: inner.slice(1, depth + 1).reduce((sum, { x }) => sum + x, 0),
      y: inner.slice(1, depth + 1).reduce((sum, { y }) => sum + y, 0),
    });
    const trackBox = boxOf(track);
    const [there, without] = [looks[0]![Math.max(track, 0)]!, looks[3]![Math.max(track, 0)]!];
    const gives: Record<string, string> = { ...PLAIN };
    if (there.border === without.border) delete gives["border-color"];
    if (there.shadow === without.shadow) delete gives["box-shadow"];
    const { corners, free } = looks[1]![Math.max(track, 0)]!;
    const cornersOf = (side: 0 | 1): Record<string, string> =>
      Object.fromEntries(Object.entries(corners[side]).map(([corner, value]) => [corner, inPx(value, trackBox, free[side])]));
    return {
      path,
      track,
      cap,
      isUnder,
      inner,
      trackBox,
      capBox: boxOf(cap),
      corners: isUnder ? [cornersOf(0), cornersOf(1)] : [{}, {}],
      free: isUnder ? [trackBox.x + free[0], box.width - trackBox.x - trackBox.width + free[1]] : [0, 0],
      outline: isUnder && cap >= 0 ? looks[1]![cap]!.outline : undefined,
      gives,
      pair: joined?.isFilled && joined.paint !== looks[0]![track]!.paint ? joined.ground : undefined,
      isEdged: (!("border-color" in gives) && !/^0px/.test(there.border)) || (!("box-shadow" in gives) && there.shadow !== "none"),
      isGround: track >= 0 && without.isFilled,
      drift,
      isNamed,
    };
  };

  /* ---- Places of a band in its week, counted from the side weeks begin at. */
  /** Further than any corner is round. */
  const beyond = (week: Week): number => week.own[0]!.box.height;
  const middleOf = ({ left, right }: Pick<Day, "left" | "right">): [number, number] => [(left + right) / 2, (left + right) / 2];
  const atHead = (week: Week): [number, number] => [week.own[0]!.left - beyond(week), week.own[0]!.left];
  const atTail = (week: Week): [number, number] => [week.own.at(-1)!.right, week.own.at(-1)!.right + beyond(week)];
  /** Where the band of a range lies in a week. `undefined`: the range is somewhere else. */
  const spanOf = ({ look, direction }: Flight, week: Week, range: Range | undefined): [number, number] | undefined => {
    const first = week.own[0]!;
    const end = week.own.at(-1)!;
    if (!range || range.end < first.key || range.start > end.key) return undefined;
    const from = week.own.find((day) => day.key >= range.start)!;
    const to = week.own.findLast((day) => day.key <= range.end)!;
    const [before, after] = direction > 0 ? look.free : [look.free[1], look.free[0]];
    // Where the look of the ends is whole by itself, the band runs between them.
    const left = range.start < first.key ? atHead(week)[0] : look.isUnder ? from.left + before : from.right;
    const right = range.end > end.key ? atTail(week)[1] : look.isUnder ? to.right - after : to.left;
    return left > right ? middleOf({ left: right, right: left }) : [left, right];
  };
  /** Where a band comes from in a week that has none yet: from the side the resting end is on. */
  const comesFrom = (week: Week, range: Range): [number, number] => {
    if (range.a < week.own[0]!.key) return atHead(week);
    if (range.a > week.own.at(-1)!.key) return atTail(week);
    return middleOf(week.own.find((day) => day.key >= range.a)!);
  };

  /** Days as they are without a range: below the band, as the days themselves lie above it. */
  const groundOf = ({ body, look }: Flight, week: Week): HTMLElement => {
    const sheet = body.ownerDocument.createElement("div");
    sheet.style.cssText = HERE;
    const shellOf = shellsIn(body, sheet);
    for (const { cell, box } of week.days) {
      const around = seatAround(cell);
      const shell = shellOf(cell.parentElement!);
      if (around) shellOf(around).removeAttribute("aria-selected");
      const parts = skinOf(cell, box, look.path, look.inner, []);
      name(parts[0]!, false, false);
      parts[0]!.removeAttribute("data-selected");
      for (const [property, value] of Object.entries(PLAIN)) if (property !== "background") parts[look.track]!.style.setProperty(property, value);
      shell.append(parts[0]!);
    }
    return sheet;
  };
  /** The days show no band of their own, and lose their colour at once. */
  const hush = ({ look }: Flight, week: Week): void => {
    for (const { cell } of week.days) {
      cell.setAttribute("data-mark-away", "");
      const part = partAt(cell, look.path, look.track);
      if (part) lend(part, { ...look.gives, ...SLOW });
    }
  };
  const bandOf = (flight: Flight, week: Week, start: readonly [number, number]): PairValue => {
    const { body, look, under, direction, width: whole } = flight;
    const { trackBox: track, corners } = look;
    const top = week.days[0]!.box.y + track.y;
    const width = whole + 4 * beyond(week);
    const make = (style: string): HTMLElement => {
      const element = body.ownerDocument.createElement("div");
      element.style.cssText = HERE + style;
      return element;
    };
    const outer = make(`top:${top}px;width:${width}px;height:${track.height}px;overflow:hidden`);
    const inner = make(`width:${width}px;height:100%;overflow:hidden`);
    const sheet = make("");
    Object.assign(outer.style, corners[1]);
    Object.assign(inner.style, corners[0]);
    outer.append(inner);
    inner.append(sheet);
    const joint = look.pair && make("width:100%;height:100%");
    if (joint) {
      Object.assign(joint.style, look.pair);
      inner.append(joint);
    }
    const first = week.own[0]!;
    const last = week.own.at(-1)!;
    const day = first.right - first.left;
    const step = week.own.length > 1 ? (last.left - first.left) / (week.own.length - 1) : day;
    const [before, after] = look.free;
    /**
     * How much the two ends are one: whole up to two days, nothing from three on, nor where the band goes on in another week or leaves
     * this one, nor while there is less of it than a day.
     */
    const unity = (from: number, to: number): number => {
      const gone = week.leaves === undefined ? 0 : Math.abs(from - week.leaves) / (step / 2);
      const wide = (to - from + before + after) / day;
      const outside = Math.max(first.left - from, to - last.right, 0);
      return (
        clamp((2 - (to - from + before + after - day) / step) * MELT, 0, 1) *
        clamp(1 - outside / beyond(week), 0, 1) *
        clamp(1 - gone, 0, 1) *
        clamp(wide * 4 - 3, 0, 1)
      );
    };
    const shellOf = shellsIn(body, sheet);
    const skins = (week.skins = new Map<Day, HTMLElement[]>());
    for (const day of week.days) {
      const { cell, box, isOutside } = day;
      const around = seatAround(cell);
      const shell = shellOf(cell.parentElement!);
      const isFree = !around?.hasAttribute("aria-disabled") && !cell.hasAttribute("data-disabled") && !cell.hasAttribute("data-unavailable");
      if (isOutside || !(isFree || chosen.has(cell))) continue;
      const parts = skinOf(cell, { ...box, y: -track.y }, look.path, look.inner, []);
      name(parts[0]!, false, false);
      // The day still shows these itself.
      for (const [property, value] of Object.entries(PLAIN)) if (!(property in look.gives)) parts[look.track]!.style.setProperty(property, value);
      if (around) {
        const seat = shellOf(around);
        seat.setAttribute("aria-selected", "true");
        seat.removeAttribute("aria-disabled");
      }
      shell.append(parts[0]!);
      skins.set(day, parts);
    }
    if (look.isGround) under.append(groundOf(flight, week));
    under.append(outer);
    const pair = pairValue(start, {
      pose: (from, to) => {
        const [left, right] = direction > 0 ? [from, to] : [whole - to, whole - from];
        const edge = right - width;
        return [
          [outer, { transform: `translateX(${edge}px)` }],
          [inner, { transform: `translateX(${left - edge}px)` }],
          [sheet, { transform: `translateX(${-left}px)` }],
          ...(joint ? [[joint, { opacity: unity(from, to) }] as [HTMLElement, Record<string, number>]] : []),
        ];
      },
      precision: () => 1,
    });
    pair.set(...start);
    hush(flight, week);
    return pair;
  };

  /** A range that begins on the last day of a week, or ends on the first one, may show no band there at all: that day looks as it will. */
  const nameEnds = ({ look }: Flight, { own, skins }: Week, range: Range | undefined): void => {
    if (!look.isUnder || !skins) return;
    const isStart = !!range && range.start === own.at(-1)!.key && range.end > range.start;
    const isEnd = !!range && range.end === own[0]!.key && range.end > range.start;
    for (const [day, parts] of skins) {
      name(parts[0]!, isStart && day === own.at(-1), isEnd && day === own[0]);
      // Its mark is another matter.
      for (const [i, part] of parts.entries())
        if (i !== look.track) for (const [property, value] of Object.entries(PLAIN)) part.style.setProperty(property, value);
    }
  };

  /* ---- Marks. */
  const markOf = (flight: Flight, day: Day, [x, y]: readonly [number, number], share: number): Mark => {
    const { body, look } = flight;
    const { capBox: cap } = look;
    const size = { width: day.box.width, height: day.box.height };
    const make = (style: string): HTMLElement => {
      const element = body.ownerDocument.createElement("div");
      element.style.cssText = HERE + style;
      return element;
    };
    const part = make(`width:${size.width}px;height:${size.height}px;z-index:9;pointer-events:none`);
    const grow = make(`width:100%;height:100%;transform-origin:${cap.x + cap.width / 2}px ${cap.y + cap.height / 2}px`);
    const lens = make(`left:${cap.x}px;top:${cap.y}px;width:${cap.width}px;height:${cap.height}px;overflow:hidden`);
    const sheet = make("");
    const parts = skinOf(day.cell, { x: 0, y: 0, ...size }, look.path, look.inner, look.isNamed);
    if (look.isUnder) for (const [property, value] of Object.entries(PLAIN)) parts[look.track]?.style.setProperty(property, value);
    // Days may have a `z-index`: the numbers lie over the look whatever it is.
    const skin = make("width:100%;height:100%;isolation:isolate");
    const shell = shellsIn(body, skin)(day.cell.parentElement!);
    if (seatAround(day.cell)) {
      shell.setAttribute("aria-selected", "true");
      shell.removeAttribute("aria-disabled");
    }
    shell.append(parts[0]!);
    lens.append(sheet);
    grow.append(skin, lens);
    part.append(grow);
    part.setAttribute("aria-hidden", "true");
    part.inert = true;
    body.append(part);
    const place = pairValue([x, y], {
      pose: (x, y) => [
        [part, { transform: `translate(${x}px, ${y}px)` }],
        [sheet, { transform: `translate(${-x - cap.x}px, ${-y - cap.y}px)` }],
      ],
      precision: () => 1,
    });
    const swell = springValue(share, {
      pose: (value) => [[grow, { transform: `scale(${0.4 + 0.6 * value})`, opacity: clamp(value * 2, 0, 1) }]],
      precision: 0.01,
    });
    place.set(x, y);
    swell.set(share);
    return { part, look: parts[0]!, lens, sheet, copies: new Set(), shellOf: shellsIn(body, sheet), place, size: swell, to: day.box };
  };
  /** The mark says which end it is, as the day it goes to does. */
  const call = (flight: Flight, mark: Mark, range: Range | undefined, key: string): void => {
    const { look } = flight;
    if (look.outline) {
      name(mark.look, true, true);
      Object.assign(mark.lens.style, look.outline);
      return;
    }
    if (range) name(mark.look, key === range.start, key === range.end);
    for (const copy of mark.sheet.querySelectorAll<HTMLElement>("[data-range-copy]")) name(copy, mark.look.hasAttribute(START), mark.look.hasAttribute(END));
    const outline = getComputedStyle(partAt(mark.look, [0, 0, 0, 0], look.cap) ?? mark.look);
    Object.assign(mark.lens.style, { borderRadius: outline.borderRadius, clipPath: outline.clipPath });
  };
  /** Every day the way can touch lies under the window, in the look of an end, without its shape. */
  const cover = (flight: Flight, mark: Mark, to: Box): void => {
    const { look, weeks } = flight;
    const [x, y] = mark.place.get();
    const { width, height } = to;
    const isOnWay = (box: Box): boolean =>
      box.x + width > Math.min(x, to.x) - 1 &&
      box.x < Math.max(x, to.x) + width + 1 &&
      box.y + height > Math.min(y, to.y) - 1 &&
      box.y < Math.max(y, to.y) + height + 1;
    for (const week of weeks)
      for (const { cell, box } of week.days) {
        if (mark.copies.has(cell) || !isOnWay(box)) continue;
        mark.copies.add(cell);
        const copy = cell.cloneNode(true) as HTMLElement;
        strip(copy);
        for (const named of copy.querySelectorAll("[id]")) named.removeAttribute("id");
        copy.removeAttribute("data-outside-month");
        copy.setAttribute("data-range-copy", "");
        copy.dataset.selected = "true";
        name(copy, mark.look.hasAttribute(START), mark.look.hasAttribute(END));
        copy.style.cssText += `;${seatOf(box)}`;
        for (let depth = 0; depth <= look.path.length; depth++) {
          const part = partAt(copy, look.path, depth);
          if (!part) break;
          if (depth) strip(part);
          if (look.isNamed[depth]) part.dataset.selected = "true";
          for (const [property, value] of Object.entries({ ...PLAIN, outline: "0", transition: "none", scale: "none" }))
            part.style.setProperty(property, value);
          if (depth === 1 && look.drift) part.style.cssText += `;position:relative;left:${look.drift.x}px;top:${look.drift.y}px`;
        }
        const shell = mark.shellOf(cell.parentElement!);
        if (seatAround(cell)) {
          shell.setAttribute("aria-selected", "true");
          shell.removeAttribute("aria-disabled");
        }
        shell.append(copy);
      }
  };
  /** A day that will be an end does not look like one before the mark is there. */
  const undress = (flight: Flight, cell: HTMLElement): void => {
    const { path, track, isEdged } = flight.look;
    cell.setAttribute("data-mark-away", "");
    const edge = isEdged ? partAt(cell, path, track) : undefined;
    if (edge) {
      if (edges.delete(cell)) giveBack(edge, ["border-radius"]);
      const key = cell.getAttribute("data-date");
      name(cell, key === last?.start, key === last?.end);
      const { borderRadius } = getComputedStyle(edge);
      lend(edge, { "border-radius": borderRadius });
      edges.set(cell, edge);
    }
    name(cell, false, false);
    const lost = bare.get(cell) ?? [];
    for (let depth = 0; depth <= path.length; depth++) {
      const part = partAt(cell, path, depth);
      if (!part) break;
      lend(part, SLOW);
      if (depth && part.hasAttribute("data-selected")) {
        part.removeAttribute("data-selected");
        lost.push(part);
      }
    }
    bare.set(cell, lost);
  };
  const dress = (cell: HTMLElement): void => {
    const lost = bare.get(cell);
    if (!lost) return;
    bare.delete(cell);
    const edge = edges.get(cell);
    if (edge && edges.delete(cell)) giveBack(edge, ["border-radius"]);
    const key = cell.getAttribute("data-date");
    const isStart = key === last?.start;
    const isEnd = key === last?.end;
    name(cell, isStart, isEnd);
    if (isStart || isEnd) for (const part of lost) part.setAttribute("data-selected", "true");
  };

  /* ---- A month in which something moves. */
  const launch = (body: HTMLElement, before: Range | undefined, now: Range | undefined): Flight | undefined => {
    const cells = cellsOf(body);
    const days = cells.filter((cell) => !isOutside(cell));
    const [from, to] = [days[0]?.getAttribute("data-date"), days.at(-1)?.getAttribute("data-date")];
    if (!from || !to || ![before, now].some((range) => range && range.start <= to && range.end >= from)) return undefined;
    const { position } = getComputedStyle(body);
    lend(body, { isolation: "isolate", ...(position === "static" ? { position: "relative" } : {}) });
    const scale = scaleOf(body);
    const direction = directionOf(body);
    const width = body.getBoundingClientRect().width / scale;
    const weeks = weeksOf(body, scale, direction, width).filter((week) => week.own.length);
    if (!weeks.length) {
      giveBack(body);
      return undefined;
    }
    const isEnd = ({ key }: Day): boolean => key === now?.start || key === now?.end;
    const all = weeks.flatMap((week) => week.own);
    const look = study(body, all[Math.floor(all.length / 2)]!, all.find(isEnd)?.cell);
    const under = body.ownerDocument.createElement("div");
    under.style.cssText = `${HERE}width:100%;height:100%;overflow:hidden;z-index:-1;pointer-events:none`;
    under.setAttribute("aria-hidden", "true");
    under.inert = true;
    body.append(under);
    const flight: Flight = { body, direction, width, weeks, look, under, marks: {} };
    flights.set(body, flight);
    return flight;
  };
  /** Everything is where it belongs. */
  const land = (flight: Flight): void => {
    const { body, weeks, under, marks, look } = flight;
    if (!flights.delete(body)) return;
    for (const week of weeks) week.band?.stop();
    for (const side of SIDES) {
      marks[side]?.place.stop();
      marks[side]?.size.stop();
      marks[side]?.part.remove();
    }
    under.remove();
    const cells = cellsOf(body).filter((cell) => cell.hasAttribute("data-mark-away"));
    const parts = cells.flatMap((cell) => look.path.concat(0).flatMap((_, depth) => partAt(cell, look.path, depth) ?? []));
    for (const cell of cells) {
      dress(cell);
      cell.removeAttribute("data-mark-away");
    }
    for (const part of parts) giveBack(part, Object.keys(PLAIN));
    // The days take over as they are, without fading in.
    for (const part of parts) if (own.has(part)) void getComputedStyle(part).backgroundColor;
    for (const part of parts) giveBack(part);
    giveBack(body);
  };
  const isMoving = ({ weeks, marks }: Flight): boolean =>
    weeks.some((week) => week.band?.isMoving) || SIDES.some((side) => marks[side]?.place.isMoving || marks[side]?.size.isMoving);

  const move = (body: HTMLElement, before: Range | undefined, now: Range | undefined): void => {
    const flight = flights.get(body) ?? launch(body, before, now);
    if (!flight) return;
    const { weeks, look, marks } = flight;
    const check = (): void => {
      if (flights.get(body) === flight && !isMoving(flight)) land(flight);
    };
    const go = { ...PACE, onRest: check };
    if (look.track >= 0)
      for (const week of weeks) {
        const was = spanOf(flight, week, before);
        const goal = spanOf(flight, week, now);
        // A first day alone is all mark: a band that grows under it would be seen around it.
        const isAlone = look.cap >= 0 && !!goal && !was && now?.a === now?.b;
        if (!week.band) {
          if (isAlone) hush(flight, week);
          if (isAlone || `${was}` === `${goal}`) continue;
          week.band = bandOf(flight, week, was ?? comesFrom(week, now!));
        } else if (!week.band.isMoving) {
          if (isAlone) continue;
          if (was ?? goal) week.band.set(...(was ?? comesFrom(week, now!)));
        }
        nameEnds(flight, week, now);
        const [left, right] = week.band.get();
        week.leaves = goal ? undefined : (week.leaves ?? left);
        const head = week.own[0]!;
        const tail = week.own.at(-1)!;
        const shut = now
          ? now.end < head.key
            ? atHead(week)
            : atTail(week)
          : middleOf({ left: Math.max(left, head.left), right: Math.min(right, tail.right) });
        const [from, to] = goal ?? shut;
        if (week.band.isMoving || from !== left || to !== right) week.band.to([from, to], go);
      }
    if (look.cap >= 0) {
      const days = weeks.flatMap((week) => week.own);
      const dayOf = (key: string | undefined): Day | undefined => (key ? days.find((day) => day.key === key) : undefined);
      const stay = new Set<HTMLElement>();
      const goals = new Set<HTMLElement>();
      // The same part of a day is the band in the middle and the mark at an end: no day shows either meanwhile.
      const isWhole = look.cap === look.track;
      for (const side of SIDES) {
        const from = dayOf(before?.[side]);
        const to = dayOf(now?.[side]);
        let mark = marks[side];
        if (!mark && from === to && !(to && isWhole)) {
          if (to) stay.add(to.cell);
          continue;
        }
        const isOne = now?.a === now?.b;
        // Both ends are born in the same place: one mark is enough.
        if (!mark && !from && side === "b" && isOne && marks.a) continue;
        const rim = now && !isOne ? (now[side] < days[0]!.key ? days[0]! : days.at(-1)!) : undefined;
        const enter = before && now && !isOne ? (before[side] < days[0]!.key ? days[0]! : days.at(-1)!) : undefined;
        if (!mark) {
          // The second end comes out of the first one, wherever that is.
          const twin = side === "b" && from && before?.a === before?.b ? marks.a : undefined;
          const { x, y } = (from ?? enter ?? to)!.box;
          mark = marks[side] = markOf(flight, (to ?? from)!, twin?.place.get() ?? [x, y], twin?.size.get() ?? (from ? 1 : 0));
        }
        const goal = to?.box ?? rim?.box ?? mark.to;
        mark.to = goal;
        call(flight, mark, now, to ? to.key : (now?.[side] ?? ""));
        cover(flight, mark, goal);
        const [x, y] = mark.place.get();
        if (mark.place.isMoving || x !== goal.x || y !== goal.y) mark.place.to([goal.x, goal.y], go);
        const size = to ? 1 : 0;
        if (mark.size.isMoving || mark.size.get() !== size) {
          const velocity = mark.size.velocity();
          mark.size.stop();
          mark.size.to(size, { ...go, velocity });
        }
        if (from) undress(flight, from.cell);
        if (to) goals.add(to.cell);
      }
      for (const cell of [...bare.keys()]) if (body.contains(cell) && (stay.has(cell) || !goals.has(cell))) dress(cell);
      for (const cell of goals) if (!stay.has(cell)) undress(flight, cell);
    }
    check();
  };

  const note = (bodies: readonly HTMLElement[]): void => {
    last = read();
    chosen = new Set(bodies.flatMap((body) => [...body.querySelectorAll<HTMLElement>('[aria-selected="true"] > [data-date]')]));
  };
  const end = (): void => {
    for (const flight of [...flights.values()]) land(flight);
  };
  return {
    note,
    end,
    change(bodies, isAnimated) {
      const before = last;
      last = read();
      if (!isAnimated || bodies.some((body) => !body.offsetWidth)) end();
      else if (!isSame(before, last)) {
        for (const [body, flight] of flights) if (!bodies.includes(body)) land(flight);
        // An end was taken by the hand: now it is the one that moves.
        if (before && last && before.a === last.b && before.b === last.a) for (const { marks } of flights.values()) [marks.a, marks.b] = [marks.b, marks.a];
        const turned = before && last && before.a === last.b && before.b === last.a ? last : before;
        for (const body of bodies) move(body, turned, last);
      }
      note(bodies);
    },
  };
}
