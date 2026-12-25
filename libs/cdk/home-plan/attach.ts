// `attachHomePlan`: a plan of a home on a canvas, with the light its lamps really give. A finger turns it, a press opens a room.
// - Nothing is drawn while nothing moves, while it is off screen or while the tab is hidden: one frame loop with the effects.
// - It never decides anything. Rooms, devices and the view are yours; it shows where they are and calls back.
import { drawingOf, startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { isDarkSurface, readColor } from "../effects/palette.ts";
import { attachDrag, clamp, reducesMotion, springValue } from "../gestures/index.tsx";
import { mixRgb, toneRgb, type LightTone, type LightValue, type Rgb } from "../light-tone/index.tsx";
import type { DeviceState } from "../device/index.tsx";
import { homePaint, isDark, mixPaint, type HomePlanColorName, type Paint } from "./colors.ts";
import { createHomePainter, type DeviceMark, type HomeMoment, type LampLight } from "./draw.ts";
import { homeDevices, type HomePlanShape } from "./plan.ts";

/** A lamp: its light, or only how bright it is (0 to 1). A blind: how far it is open (0 to 1). A door: whether it is open. */
export type HomeDeviceValue = LightValue | number | boolean;
/** What is true, what was asked and what got no answer, by the id of the device. */
export type HomePlanStates = Readonly<Record<string, DeviceState<HomeDeviceValue> | undefined>>;

export interface HomePlanOptions {
  /** Read once: another home needs another `attachHomePlan`. */
  readonly plan: HomePlanShape;
  readonly states: HomePlanStates;
  /** The open room. */
  readonly room?: string | null | undefined;
  readonly is3d?: boolean | undefined;
  /** How much sun comes through the windows, 0 to 1. @default 1 */
  readonly daylight?: number | undefined;
  /** Space at the top that the flat plan leaves free, in pixels. @default 0 */
  readonly top?: number | undefined;
  /** Where the home is turned to at the beginning, in degrees. @default -26 */
  readonly turn?: number | undefined;
  /** It stands up this long after it has come into view, in ms. @default 700 */
  readonly standDelay?: number | undefined;
  /** It came to rest after it was turned. */
  onTurnEnd?(degrees: number): void;
}

export interface HomePlanController {
  /** Reads all options again and moves to them. */
  update(): void;
  /** Turns the home by some degrees. */
  turnBy(degrees: number): void;
  destroy(): void;
}

/** How bright, for a lamp in any form. */
export const levelOf = (value: HomeDeviceValue | undefined): number =>
  value === undefined ? 0 : typeof value === "object" ? (value.brightness ?? 1) : Number(value);
const toneOf = (value: HomeDeviceValue | undefined): LightTone | undefined => (typeof value === "object" ? value.tone : undefined);
/** Always three: a lamp may change from one color to a gradient. */
const threeOf = (tone: LightTone): readonly Rgb[] => {
  const colors = toneRgb(tone);
  return colors.length === 3 ? colors : [colors[0]!, colors[0]!, colors[0]!];
};

interface LampRun extends LampLight {
  goal: readonly Rgb[] | undefined;
  tone: string;
}

/** How a lamp gets brighter and changes its color, per second; how fast a blind moves. */
const BRIGHTEN = 13;
const RECOLOR = 12;
const BLIND = 0.62;
/** A new look, in ms. */
const RELOOK = 260;
const STAND = { stiffness: 120, damping: 17 };
const LIE_DOWN = { stiffness: 190, damping: 26 };
const TURN = { stiffness: 120, damping: 19 };
const RUN_ON = { stiffness: 34, damping: 11.5 };
const ZOOM = { stiffness: 210, damping: 27 };
const SWING = { stiffness: 160, damping: 17 };
/** Degrees per pixel. */
const GEAR = 0.42;

export function attachHomePlan(root: HTMLElement, options: HomePlanOptions): HomePlanController {
  const { plan } = options;
  const view = root.ownerDocument.defaultView!;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-home-plan-canvas]")!;
  const context = canvas.getContext("2d");
  // Without a canvas the picture of the page stays, and its buttons work.
  if (!context) return { update() {}, turnBy() {}, destroy() {} };
  const painter = createHomePainter(plan, root.ownerDocument);
  const devices = homeDevices(plan);
  let isGone = false;

  /* What moves */
  // No `draw`: every frame reads all of them together, so nothing is drawn twice.
  const wake = (): void => wakeDrawing(canvas);
  const stand = springValue(0, { precision: 0.01 });
  const turn = springValue(options.turn ?? -26, { precision: 0.2 });
  // One spring per room. They are alike, so from one room to the next the two always add up to one: the camera goes straight across.
  const zooms = new Map(plan.rooms.map(({ id }) => [id, springValue(id === options.room ? 1 : 0, { precision: 0.01 })]));
  const swings = new Map((plan.doors ?? []).map((door) => [door.id, springValue(0, { precision: 0.02 })]));
  const springs = [stand, turn, ...zooms.values(), ...swings.values()];
  const open: Record<string, number> = {};
  const lamps: Record<string, LampRun> = {};
  const blinds: Record<string, number> = {};
  const doors: Record<string, number> = {};
  const notes: Record<string, DeviceMark> = {};
  for (const { id, kind } of devices) if (kind !== "lamp") notes[id] = { share: 0, isAsked: false, isLost: false };
  let daylight = options.daylight ?? 1;
  let turnGoal: number | undefined;

  const valueOf = (id: string): HomeDeviceValue | undefined => options.states[id]?.value;
  for (const { id } of plan.lamps ?? []) {
    const tone = toneOf(valueOf(id));
    const colors = tone && threeOf(tone);
    lamps[id] = { level: levelOf(valueOf(id)), colors, goal: colors, tone: JSON.stringify(tone), version: 0, isAsked: false, isLost: false };
  }
  for (const { id } of plan.blinds ?? []) blinds[id] = valueOf(id) === undefined ? 1 : levelOf(valueOf(id));
  for (const [id, swing] of swings) swing.set(levelOf(valueOf(id)));

  /** One step of everything that is not a spring. `true` while something is on its way. */
  const step = (delta: number): boolean => {
    let isBusy = false;
    const near = (from: number, to: number, share: number): number => (Math.abs(to - from) < 0.004 ? to : ((isBusy = true), from + (to - from) * share));
    for (const [id, lamp] of Object.entries(lamps)) {
      lamp.level = near(lamp.level, levelOf(valueOf(id)), 1 - Math.exp(-BRIGHTEN * delta));
      if (lamp.isAsked) isBusy = true;
      const { goal, colors } = lamp;
      if (goal === colors) continue;
      const next = goal && colors?.map((color, i) => mixRgb(color, goal[i]!, 1 - Math.exp(-RECOLOR * delta)));
      const isThere = !next || next.every((color, i) => color.every((part, k) => Math.abs(part - goal[i]![k]!) < 1.5));
      lamp.colors = isThere ? goal : next;
      lamp.version++;
      isBusy = true;
    }
    for (const id of Object.keys(blinds)) {
      const goal = valueOf(id) === undefined ? 1 : levelOf(valueOf(id));
      const way = goal - blinds[id]!;
      if (Math.abs(way) < 0.001) blinds[id] = goal;
      else {
        blinds[id]! += clamp(way, -BLIND * delta, BLIND * delta);
        isBusy = true;
      }
    }
    for (const note of Object.values(notes)) {
      note.share = near(note.share, note.isAsked || note.isLost ? 1 : 0, 1 - Math.exp(-BRIGHTEN * delta));
      if (note.isAsked) isBusy = true;
    }
    daylight = near(daylight, options.daylight ?? 1, 1 - Math.exp(-4 * delta));
    return isBusy;
  };

  /* Colors */
  let paint: Paint | undefined;
  let look: { from: Paint; to: Paint; start: number } | undefined;
  let last = "";
  /** A color of yours in any form CSS knows, as the page shows it. */
  const colorOf = (name: HomePlanColorName): Rgb | undefined => {
    const variable = `--home-plan-${name}`;
    if (!view.getComputedStyle(root).getPropertyValue(variable).trim()) return undefined;
    canvas.style.color = `var(${variable})`;
    const color = readColor(view.getComputedStyle(canvas).color);
    canvas.style.color = "";
    return color;
  };
  const relook = (): void => {
    const text = isDarkSurface(readColor(view.getComputedStyle(root.parentElement ?? root).color));
    const card = colorOf("card") ?? (text ? [25, 25, 28] : [255, 255, 255]);
    const floor = colorOf("floor");
    const next = homePaint(card, { floor, walls: colorOf("walls"), furniture: colorOf("furniture"), light: colorOf("light") });
    // Words on a card of your own color must stay readable, whatever the theme of the page.
    root.dataset.tone = isDark(card) ? "dark" : "light";
    root.dataset.floorTone = isDark(next.floor) ? "dark" : "light";
    const all = JSON.stringify(next);
    if (all === last) return;
    last = all;
    if (paint && !reducesMotion()) look = { from: paint, to: next, start: view.performance.now() };
    else {
      look = undefined;
      paint = next;
    }
  };

  /* Parts that lie over the canvas */
  const tags = new Map<string, HTMLElement>();
  const doorsOfRooms = new Map<string, HTMLElement>();
  const marks = new Map<string, HTMLElement>();
  const collect = (): void => {
    for (const [name, into] of [
      ["tag", tags],
      ["room", doorsOfRooms],
      ["device", marks],
    ] as const) {
      into.clear();
      for (const element of root.querySelectorAll<HTMLElement>(`[data-home-plan-${name}]`)) into.set(element.getAttribute(`data-home-plan-${name}`)!, element);
    }
  };
  const place = (moment: HomeMoment): void => {
    const share = clamp(moment.stand, 0, 1);
    let near = 0;
    for (const { id } of plan.rooms) near += clamp(moment.open[id]!, 0, 1);
    for (const { id, box, labelAt } of plan.rooms) {
      const tag = tags.get(id);
      if (!tag) continue;
      const [x0, y0] = painter.at(...(labelAt ?? ([box[0] + 12, box[1] + 10] as const)));
      const [x1, y1] = painter.at((box[0] + box[2]) / 2, (box[1] + box[3]) / 2);
      tag.style.transform = `translate(${x0 + (x1 - x0) * share}px,${y0 + (y1 - y0) * share}px) translate(${-50 * share}%,${-50 * share}%)`;
      const own = share < 0.5 ? clamp(moment.open[id]!, 0, 1) : 0;
      tag.style.opacity = String(clamp(1 - (near - own) * 1.6, 0, 1));
      tag.style.setProperty("--stand", String(share));
    }
    for (const { id, at, height } of devices) {
      const mark = marks.get(id);
      if (mark) mark.style.transform = `translate(${painter.at(...at, height * share).join("px,")}px) translate(-50%,-50%)`;
    }
  };
  /** Rooms are pressed where they are seen. Set when the home rests: nobody hits a room that moves. */
  const outline = (): void => {
    for (const { id, box } of plan.rooms) {
      const button = doorsOfRooms.get(id);
      if (!button) continue;
      const [a, b, c, d] = [box[0] + 3, box[1] + 3, box[2] - 3, box[3] - 3];
      const corners = [painter.at(a, b), painter.at(c, b), painter.at(c, d), painter.at(a, d)];
      button.style.clipPath = `polygon(${corners.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
    }
  };

  let width = 0;
  let height = 0;
  const momentNow = (): HomeMoment => {
    for (const [id, swing] of swings) doors[id] = swing.get();
    for (const [id, zoom] of zooms) open[id] = zoom.get();
    return {
      width,
      height,
      top: options.top ?? 0,
      stand: stand.get(),
      yaw: turn.get(),
      open,
      doors,
      blinds,
      lamps,
      marks: notes,
      daylight,
      time: view.performance.now(),
    };
  };
  const draw = (delta: number): boolean => {
    if (!width || !height) return false;
    let isBusy = step(delta);
    if (look) {
      const share = clamp((view.performance.now() - look.start) / RELOOK, 0, 1);
      paint = share < 1 ? mixPaint(look.from, look.to, share * share * (3 - 2 * share)) : look.to;
      if (share < 1) isBusy = true;
      else look = undefined;
    }
    if (springs.some((spring) => spring.isMoving)) isBusy = true;
    const moment = momentNow();
    const fine = Math.min(2, view.devicePixelRatio || 1);
    const [w, h] = [Math.round(width * fine), Math.round(height * fine)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    context.setTransform(fine, 0, 0, fine, 0, 0);
    context.clearRect(0, 0, width, height);
    painter.draw(context, moment, paint!);
    place(moment);
    if (!isBusy) outline();
    if (root.dataset.live === undefined) {
      // From here on the canvas shows what the first picture of the server showed.
      root.dataset.live = "";
      root.dataset.view ??= "flat";
      outline();
    }
    return isBusy;
  };

  /* Standing up */
  let wants3d = false;
  let hasBeenSeen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const rise = (): void => {
    if (!hasBeenSeen || wants3d === !!options.is3d) return;
    wants3d = !!options.is3d;
    root.dataset.view = wants3d ? "3d" : "flat";
    stand.to(wants3d ? 1 : 0, wants3d ? STAND : LIE_DOWN);
    wake();
  };
  const seen = new view.IntersectionObserver(
    ([entry]) => {
      if (!entry!.isIntersecting) return;
      seen.disconnect();
      timer = setTimeout(
        () => {
          hasBeenSeen = true;
          rise();
        },
        reducesMotion() ? 0 : (options.standDelay ?? 700),
      );
    },
    { threshold: 0.35 },
  );

  /* Turning */
  const turnTo = (degrees: number, spring: { stiffness: number; damping: number; velocity?: number }): void => {
    turn.to(degrees, {
      ...spring,
      onRest() {
        turnGoal = undefined;
        options.onTurnEnd?.(turn.get());
      },
    });
    wake();
  };
  const turnBy = (degrees: number): void => {
    turnGoal = (turnGoal ?? turn.get()) + degrees;
    turnTo(turnGoal, TURN);
  };
  let from = 0;
  const drag = attachDrag(root, {
    axis: "x",
    canStart: (event) => wants3d && !(event.target as Element).closest("[data-home-plan-controls]"),
    onStart() {
      turn.stop();
      turnGoal = undefined;
      from = turn.get();
      root.dataset.dragging = "";
    },
    onMove({ x }) {
      turn.set(from - x * GEAR);
      wake();
    },
    onEnd({ vx, isCancelled }) {
      delete root.dataset.dragging;
      const velocity = isCancelled ? 0 : clamp(-vx * GEAR, -900, 900);
      turnTo(turn.get() + velocity * 0.32, { ...RUN_ON, velocity });
    },
  });
  const onKey = (event: KeyboardEvent): void => {
    const way = event.key === "ArrowLeft" ? 30 : event.key === "ArrowRight" ? -30 : 0;
    if (!way || !wants3d || (event.target as Element).closest("[data-home-plan-controls]")) return;
    event.preventDefault();
    turnBy(way);
  };
  root.addEventListener("keydown", onKey);

  /** Where everything was told to go the last time. */
  let opened = options.room ?? undefined;
  const goals = new Map([...swings.keys()].map((id) => [id, levelOf(valueOf(id))]));
  const update = (): void => {
    if (isGone) return;
    collect();
    for (const { id } of plan.lamps ?? []) {
      const state = options.states[id];
      const lamp = lamps[id]!;
      const tone = toneOf(state?.value);
      const text = JSON.stringify(tone);
      if (text !== lamp.tone) {
        lamp.tone = text;
        lamp.goal = tone && threeOf(tone);
        // From the light of the plan to a color of its own there is nothing to mix.
        lamp.colors ??= lamp.goal;
        lamp.version++;
      }
      lamp.isAsked = state?.asked !== undefined;
      lamp.isLost = !lamp.isAsked && !!state?.isUnanswered;
    }
    for (const [id, note] of Object.entries(notes)) {
      const state = options.states[id];
      note.isAsked = state?.asked !== undefined;
      note.isLost = !note.isAsked && !!state?.isUnanswered;
    }
    for (const [id, swing] of swings) {
      const goal = levelOf(valueOf(id));
      if (goals.get(id) !== goal) {
        goals.set(id, goal);
        swing.to(goal, SWING);
      }
    }
    const room = options.room ?? undefined;
    if (room !== opened) {
      for (const [id, zoom] of zooms) if (id === room || id === opened || zoom.get() || zoom.isMoving) zoom.to(id === room ? 1 : 0, ZOOM);
      opened = room;
    }
    rise();
    if (drawingOf(canvas)) relook();
    wake();
  };
  startDrawing(canvas, {
    interval: 0,
    draw,
    resize(w, h) {
      width = w;
      height = h;
    },
    recheck: relook,
  });
  relook();
  update();
  seen.observe(root);
  return {
    update,
    turnBy,
    destroy() {
      isGone = true;
      clearTimeout(timer);
      seen.disconnect();
      drag.destroy();
      root.removeEventListener("keydown", onKey);
      for (const spring of springs) spring.stop();
      stopDrawing(canvas);
    },
  };
}
