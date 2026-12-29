// `attachCalendarOpening`: a week that opens to its month. The week stays, the others come from behind its upper and its lower edge, what is
// below moves on. By a press, a key, the app, or a finger on the handle, one to one.
// Spec: docs/design/specs/2026-12-24-calendars-design.md.
//
// - The month is in the page for as long as anything of it can be seen (`hold`); the week alone is put in when it is closed and still.
// - One number, the height of the weeks that is seen, drives everything: `transform` only. Three boxes move against each other: the grid cuts
//   below, its body above, the weeks go behind both. The real height changes along only in a painted box that grows with the calendar.
import { untrack } from "@rivetjs/reactivity";
import { attachDrag, clamp, reducesMotion, springValue } from "../gestures/index.tsx";
import { focusedDate, isCalendarDisabled, type AnyCalendarState } from "../state/calendar.ts";
import { cellKey } from "./behaviour.tsx";
import { lender, lookAround, roomBelow, UNANCHORED, type Around } from "./motion-around.ts";
import { scaleOf } from "./motion-box.ts";

export interface CalendarOpeningOptions {
  /** Opens and closes at once, and a finger does not move it. Read when something moves. */
  readonly isDisabled?: boolean;
  isExpanded(): boolean;
  /** A finger decided. */
  setExpanded(isExpanded: boolean): void;
  /** The month has to be in the page although the calendar is closed. */
  hold(isHeld: boolean): void;
}
export interface CalendarOpening {
  /** A press that was there before this. */
  press(event: PointerEvent): void;
  /** The calendar was opened or closed, and `isExpanded` says so. The month is in the page. */
  change(): void;
  readonly isMoving: boolean;
  destroy(): void;
}

/** Critically damped, looks finished after 280 ms. */
const PACE = 22;
const SPRING = { stiffness: PACE * PACE, damping: 2 * PACE };
/** Faster than this, in px per second, a finger decides by its direction. */
const FLICK = 250;
/** Past either end it follows this much. */
const PULL = 0.3;

interface Shape {
  table: HTMLElement;
  body: HTMLElement;
  /** What stands above the weeks. */
  heads: HTMLElement[];
  rows: HTMLElement[];
  /** From one week to the next. */
  step: number;
  /** The week that stays. */
  index: number;
  /** Height of the grid with its month. */
  whole: number;
  around: Around;
  scale: number;
}

const px = (value: number): string => `${+value.toFixed(3)}px`;

export function attachCalendarOpening(state: AnyCalendarState, handle: HTMLElement, options: CalendarOpeningOptions): CalendarOpening {
  const { lend, giveBack } = lender();
  let shape: Shape | undefined;
  /** Height at the start of the finger. */
  let from: number | undefined;

  const isMode = (): boolean => !options.isDisabled && typeof Element.prototype.animate === "function";
  const closed = (): number => -(shape!.rows.length - 1) * shape!.step;

  /** `value`: height that is not seen, 0 with the whole month, negative. */
  const pose = (value: number): [HTMLElement, Record<string, string>][] => {
    if (!shape) return [];
    const { table, body, heads, rows, step, index, whole, around } = shape;
    const share = rows.length > 1 ? clamp(value / closed(), 0, 1) : 0;
    const up = around.isReal ? 0 : value;
    const out: [HTMLElement, Record<string, string>][] = [
      [table, around.isReal ? { height: px(whole + value) } : { transform: `translateY(${px(value * (around.movers.get(table) ?? 0) + value)})` }],
      [body, { transform: `translateY(${px(-up)})` }],
      ...heads.map((head): [HTMLElement, Record<string, string>] => [head, { transform: `translateY(${px(-up)})` }]),
      ...rows.map((row): [HTMLElement, Record<string, string>] => [row, { transform: `translateY(${px(-share * index * step)})` }]),
    ];
    for (const [element, rate] of around.movers) if (element !== table) out.push([element, { transform: `translateY(${px(value * rate)})` }]);
    return out;
  };
  const height = springValue(0, { pose });

  const rest = (): void => {
    shape = undefined;
    giveBack();
    state.motion?.still(false);
    options.hold(options.isExpanded());
  };

  /** The month is in the page and nothing of ours on it. */
  const read = (): boolean => {
    const table = handle.closest("[data-rv-calendar]")?.querySelector<HTMLElement>("[role=grid]");
    const body = table?.querySelector<HTMLElement>("tbody:not([inert]), [role=rowgroup]:not([inert])");
    if (!table || !body) return false;
    state.motion?.still(true);
    const rows = ([...body.children] as HTMLElement[]).filter((row) => !row.inert);
    // A week has to be a box to be moved. Where it is none, its days are placed by the grid of the body.
    if (rows.some((row) => getComputedStyle(row).display === "contents"))
      for (const row of rows) lend(row, { display: "grid", "grid-column": "1 / -1", "grid-template-columns": "subgrid" });
    const scale = scaleOf(table);
    const [first, second] = rows.map((row) => row.getBoundingClientRect().top);
    const step = second === undefined ? 0 : (second - first!) / scale;
    const day = cellKey(untrack(() => focusedDate(state)));
    const index = Math.max(
      0,
      rows.findIndex((row) => row.querySelector(`[data-date="${day}"]:not([data-outside-month])`)),
    );
    const whole = table.getBoundingClientRect().height / scale;
    const heads = ([...table.children] as HTMLElement[]).filter((child) => child !== body && !child.inert);
    const { display, position } = getComputedStyle(table);
    const week = whole - (rows.length - 1) * step;
    const around: Around = rows.length > 1 ? lookAround([table], whole, week, scale) : { movers: new Map(), cutters: new Map(), isReal: false };
    shape = { table, body, heads, rows, step, index, whole, around, scale };
    lend(table, {
      ...UNANCHORED,
      ...(position === "static" ? { position: "relative" } : {}),
      transform: "",
      "box-sizing": "border-box",
      height: px(whole),
      ...(display.endsWith("flex") ? { "justify-content": "flex-start" } : { "align-content": "start" }),
      "overflow-y": "clip",
      "overflow-x": "visible",
    });
    lend(body, { transform: "", "overflow-y": "clip", "overflow-x": "visible" });
    for (const element of [...heads, ...rows, ...around.movers.keys()]) lend(element, { transform: "" });
    // The layout has the whole month meanwhile: a box that cuts has room for it.
    return true;
  };

  const go = (velocity: number): void => {
    const target = options.isExpanded() ? 0 : closed();
    const limit = PACE * Math.abs(height.get() - target);
    height.to(target, { ...SPRING, velocity: clamp(velocity, -limit, limit), onRest: rest });
  };

  const gesture = attachDrag(handle, {
    axis: "y",
    threshold: 4,
    canStart: () => isMode() && !untrack(() => isCalendarDisabled(state)),
    onStart() {
      if (shape) height.stop();
      else {
        const isOpen = options.isExpanded();
        options.hold(true);
        if (!read()) return;
        height.set(isOpen ? 0 : closed());
      }
      from = height.get();
    },
    onMove({ y }) {
      if (from === undefined || !shape) return;
      const value = from + y / shape.scale;
      const low = closed();
      height.set(value > 0 ? value * PULL : value < low ? low + (value - low) * PULL : value);
    },
    onEnd({ vy, isCancelled }) {
      if (from === undefined || !shape) return;
      from = undefined;
      const velocity = vy / shape.scale;
      const isOpen = isCancelled ? options.isExpanded() : Math.abs(velocity) > FLICK ? velocity > 0 : height.get() > closed() / 2;
      if (isOpen !== options.isExpanded()) options.setExpanded(isOpen);
      go(velocity);
    },
  });

  // An open month stays in the page when it is closed from outside.
  options.hold(options.isExpanded());

  return {
    press: gesture.press,
    change() {
      // The finger is at it, or was.
      if (from !== undefined) return;
      if (!isMode() || reducesMotion() || document.hidden) {
        height.stop();
        return rest();
      }
      const velocity = height.velocity();
      if (!shape) {
        if (!read()) return rest();
        height.set(options.isExpanded() ? closed() : 0);
      } else height.stop();
      go(velocity);
    },
    get isMoving() {
      return shape !== undefined;
    },
    destroy() {
      height.stop();
      gesture.destroy();
      shape = undefined;
      state.motion?.still(false);
      giveBack();
    },
  };
}
