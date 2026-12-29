// The time axis of a watering plan under a finger. Reads its parts by attribute:
//   [data-watering-time]                       everything below
//     [data-watering-row=<zone>]               pulled sideways for more minutes, pressed to open; keys as well
//       g[data-watering-pieces]                one <rect> for each time the zone gets water
//       [data-watering-grip]                   at the end of the last one
//     g[data-watering-rests]                   one <rect> for each rest of the pump
//     path[data-watering-curve]                the pressure, in the box of `PRESSURE_VIEW`
//     [data-watering-band], [data-watering-line=goAt|stopAt]
//     [data-watering-knobs] > [data-watering-knob=goAt|stopAt]
//     [data-watering-done], [data-watering-lost]   rects of clip paths: what has happened, and what went wrong
//     [data-watering-dot], [data-watering-now]     now: on the pressure, and on the axis
//       [data-watering-now-label]              in the second one: stays inside of the axis
//         [data-watering-clock]                the time is written here
//     [data-watering-track]                    as wide as the axis
//     g[data-watering-hours]                   one <text> for each time
// All of them may be missing, and come, go or be made again before a `refresh`. A control of the app in a row keeps its press.
// Every frame writes attributes of SVG and transforms, no layout. At rest there are no frames.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { attachDrag, clamp, controlIn, reducesMotion, setText, targetOf, tick, type Gesture } from "../gestures/index.tsx";
import { KNOB, knobPlaces, movePressure, pressureLine, pressurePath, pressurePlace, wateringMarks, wateringPicture, type WateringPicture } from "./picture.ts";
import { pressureAt, PRESSURE_FULL, type WateringProgress, type WateringPump, type WateringSettings, type WateringZone } from "./plan.ts";

export interface WateringLanesOptions {
  readonly zones: readonly WateringZone[];
  readonly settings: WateringSettings;
  readonly progress?: WateringProgress | undefined;
  /** The most minutes of a zone. @default 30 */
  readonly most?: number;
  /** Minutes cannot be changed: water runs, or the evening is skipped. */
  readonly isLocked?: boolean;
  /** Text of a minute on the axis: "05:30". */
  time(minute: number): string;
  /** Minutes of a zone, before the season. `isDone`: the finger let go. */
  onMinutes?(zone: string, minutes: number, isDone: boolean): void;
  /** The zone was pressed, or Enter. */
  onOpen?(zone: string): void;
  onPump?(pump: WateringPump, isDone: boolean): void;
  /** What a finger or a key is at, `null` some time after it. */
  onHold?(what: { zone?: string; line?: "stopAt" | "goAt" } | null): void;
}

export interface WateringLanes {
  /** The options changed. */
  refresh(): void;
  press(event: PointerEvent): void;
  key(event: KeyboardEvent): void;
  destroy(): void;
}

/** A value on its way, with its speed. */
interface Run {
  value: number;
  speed: number;
}
const SVG = "http://www.w3.org/2000/svg";
/** What was changed last stays in the words this long. */
const STAYS = 2200;

const set = (element: Element | null | undefined, name: string, value: string): void => {
  if (element && element.getAttribute(name) !== value) element.setAttribute(name, value);
};
const percent = (share: number): string => `${+(share * 100).toFixed(3)}%`;

const lanes = new WeakMap<HTMLElement, WateringLanes>();

export function attachWateringLanes(root: HTMLElement, options: WateringLanesOptions): WateringLanes {
  const existing = lanes.get(root);
  if (existing) return existing;
  const part = <T extends Element = SVGElement>(name: string): T | null => root.querySelector<T>(`[data-watering-${name}]`);
  // Without one of its own the axis is as wide as everything.
  const track = part<HTMLElement>("track") ?? root;
  const find = () => ({
    rests: part("rests"),
    curve: part("curve"),
    band: part("band"),
    lost: part("lost"),
    dones: [...root.querySelectorAll("[data-watering-done]")],
    edges: (["goAt", "stopAt"] as const).map((name) => [name, part(`line=${name}`), part<HTMLElement>(`knob=${name}`)] as const),
    hours: part<SVGGElement>("hours"),
    tag: part<HTMLElement>("now"),
    label: part<HTMLElement>("now-label"),
    clock: part<HTMLElement>("clock"),
    dot: part<HTMLElement>("dot"),
    knobs: part<HTMLElement>("knobs"),
  });
  let parts = find();
  interface Row {
    row: HTMLElement;
    pieces: Element | null;
    grip: Element | null;
  }
  const collect = (): Map<string, Row> =>
    new Map(
      [...root.querySelectorAll<HTMLElement>("[data-watering-row]")].map((row) => [
        row.getAttribute("data-watering-row")!,
        { row, pieces: row.querySelector("[data-watering-pieces]"), grip: row.querySelector("[data-watering-grip]") },
      ]),
    );
  let rows = collect();

  /* What a finger does to the plan, before the app has heard of it */
  let held: { zone: string; minutes: number } | undefined;
  let line: "stopAt" | "goAt" | undefined;
  const zonesNow = (): readonly WateringZone[] =>
    held ? options.zones.map((zone) => (zone.id === held!.zone ? { ...zone, minutes: held!.minutes } : zone)) : options.zones;
  let pump = options.settings.pump;
  const read = (): WateringPicture =>
    wateringPicture({
      zones: zonesNow(),
      settings: line && pump ? { ...options.settings, pump } : options.settings,
      progress: options.progress,
      held: held?.zone,
    });

  let picture = read();
  let goalSpan = picture.span;
  let line2: number[] = [];
  const span: Run = { value: picture.span, speed: 0 };
  const limits = { goAt: { value: pump?.goAt ?? 0, speed: 0 }, stopAt: { value: pump?.stopAt ?? 0, speed: 0 } };
  /** A piece as it is drawn. */
  interface Drawn {
    zone: string | undefined;
    rect: SVGRectElement;
    from: Run;
    to: Run;
  }
  const drawn = new Map<string, Drawn>();
  const holderOf = (zone: string | undefined): Element | null => (zone === undefined ? parts.rests : (rows.get(zone)?.pieces ?? null));
  const create = (key: string, zone: string | undefined, from: number, to: number, given?: SVGRectElement): void => {
    const rect = given ?? root.ownerDocument.createElementNS(SVG, "rect");
    if (!given) {
      for (const [name, value] of [
        ["y", "0"],
        ["height", "100%"],
      ] as const)
        rect.setAttribute(name, value);
      holderOf(zone)?.append(rect);
    }
    drawn.set(key, { zone, rect, from: { value: from, speed: 0 }, to: { value: to, speed: 0 } });
  };
  // What the server drew is taken over as it is.
  {
    const seen = new Map<Element, number>();
    for (const { key, zone, from, to } of picture.pieces) {
      const holder = holderOf(zone);
      if (!holder) continue;
      const n = seen.get(holder) ?? 0;
      seen.set(holder, n + 1);
      create(key, zone, from, to, holder.children[n] as SVGRectElement | undefined);
    }
  }

  /** A spring, one frame further. `true` while it moves. */
  const spring = (run: Run, goal: number, delta: number): boolean => {
    if (reducesMotion()) {
      run.value = goal;
      run.speed = 0;
      return false;
    }
    for (let i = 0; i < 4; i++) {
      run.speed += ((-300 * (run.value - goal) - 33 * run.speed) * delta) / 4;
      run.value += (run.speed * delta) / 4;
    }
    if (Math.abs(run.value - goal) > 0.02 || Math.abs(run.speed) > 0.1) return true;
    run.value = goal;
    run.speed = 0;
    return false;
  };

  const move = (delta: number): boolean => {
    let isBusy = false;
    const want = new Map(picture.pieces.map((piece) => [piece.key, piece]));
    const last: Record<string, number> = {};
    for (const { key, zone, from, to } of picture.pieces) {
      last[zone ?? ""] = to;
      if (drawn.has(key)) continue;
      // A new piece comes off the end of the one before it; a rest grows where it begins.
      const [id, n] = [key.slice(0, key.lastIndexOf(":")), Number(key.slice(key.lastIndexOf(":") + 1))];
      const before = zone === undefined ? undefined : drawn.get(`${id}:${n - 1}`);
      const at = before?.to.value ?? from;
      create(key, zone, reducesMotion() ? from : at, reducesMotion() ? to : at);
    }
    for (const [key, piece] of drawn) {
      const goal = want.get(key);
      const id = key.slice(0, key.lastIndexOf(":"));
      const end = id ? (last[id] ?? (piece.from.value + piece.to.value) / 2) : (piece.from.value + piece.to.value) / 2;
      const [from, to] = goal ? [goal.from, goal.to] : [end, end];
      // Under a finger what is near is there at once.
      if (held && goal && Math.abs(from - piece.from.value) < 3 && Math.abs(to - piece.to.value) < 3) {
        piece.from = { value: from, speed: 0 };
        piece.to = { value: to, speed: 0 };
      } else {
        const a = spring(piece.from, from, delta);
        const b = spring(piece.to, to, delta);
        isBusy ||= a || b;
      }
      if (!goal && (piece.to.value - piece.from.value < 0.15 || !isBusy)) {
        piece.rect.remove();
        drawn.delete(key);
      }
    }
    isBusy = spring(span, goalSpan, delta) || isBusy;
    if (!pump) return isBusy;
    const now = line ? pump : options.settings.pump!;
    for (const which of ["goAt", "stopAt"] as const) {
      if (line) limits[which] = { value: now[which], speed: 0 };
      else isBusy = spring(limits[which], now[which], delta) || isBusy;
    }
    const goals = pressureLine(picture.plan, span.value, now);
    const share = held || line || !line2.length || reducesMotion() ? 1 : 1 - Math.exp(-delta * 13);
    line2 = goals.map((goal, i) => {
      const from = line2[i] ?? goal;
      if (Math.abs(goal - from) < 0.01) return goal;
      if (share < 1) isBusy = true;
      return from + (goal - from) * share;
    });
    return isBusy;
  };

  let width = 0;
  const paint = (): void => {
    const { progress } = options;
    const { band, clock, curve, dones, dot, edges, hours, label, lost, tag } = parts;
    const x = (minute: number): string => percent(minute / span.value);
    for (const { rect, from, to } of drawn.values()) {
      set(rect, "x", x(from.value));
      set(rect, "width", percent(Math.max(0, to.value - from.value) / span.value));
    }
    for (const [id, { grip }] of rows) {
      const count = picture.pieces.filter((piece) => piece.zone === id).length;
      const end = drawn.get(`${id}:${count - 1}`);
      if (!grip) continue;
      set(grip, "x", end ? x(end.to.value) : "0%");
      // Too short a piece has no room for it.
      grip.toggleAttribute("data-away", !end || ((end.to.value - end.from.value) / span.value) * (width || 260) < 12);
    }
    const now = progress ? clamp(progress.at / span.value, 0, 1) : 0;
    const isLost = progress?.state === "failed";
    const bad = isLost ? clamp(progress.since / span.value, 0, 1) : now;
    for (const done of dones) set(done, "width", percent(done.hasAttribute("data-until-lost") ? bad : now));
    set(lost, "x", percent(bad));
    set(lost, "width", percent(now - bad));
    root.toggleAttribute("data-live", !!progress);
    if (pump) {
      set(curve, "d", pressurePath(line2, pump));
      const places = knobPlaces({ goAt: limits.goAt.value, stopAt: limits.stopAt.value, full: pump.full });
      const lines = { goAt: pressurePlace(limits.goAt.value, pump), stopAt: pressurePlace(limits.stopAt.value, pump) };
      set(band, "y", `${lines.goAt.toFixed(2)}%`);
      set(band, "height", `${Math.max(0, lines.stopAt - lines.goAt).toFixed(2)}%`);
      for (const [name, edge, knob] of edges) {
        for (const end of ["y1", "y2"]) set(edge, end, `${lines[name].toFixed(2)}%`);
        edge?.toggleAttribute("data-held", line === name);
        if (knob) knob.style.transform = knobTransform(places[name]);
      }
      if (dot && progress)
        dot.style.transform = wateringDot(now, pressurePlace(progress.pressures?.at(-1)?.[1] ?? pressureAt(picture.plan, progress.at, pump), pump));
    }
    if (tag && progress) {
      tag.style.transform = `translateX(${percent(now)})`;
      label?.style.setProperty("transform", `translateX(${percent(-now)})`);
      if (clock) setText(clock, options.time(progress.at));
    }
    if (hours) paintHours(hours, now);
  };
  const paintHours = (holder: SVGGElement, now: number): void => {
    const marks = wateringMarks(goalSpan);
    const room = width || 260;
    const wide = (parts.label?.clientWidth ?? 0) / room;
    while (holder.children.length > marks.length) holder.lastElementChild!.remove();
    marks.forEach((minute, i) => {
      let text = holder.children[i];
      if (!text) {
        text = root.ownerDocument.createElementNS(SVG, "text");
        text.setAttribute("y", "50%");
        holder.append(text);
      }
      const share = minute / span.value;
      set(text, "x", percent(share));
      set(text, "text-anchor", i ? "middle" : "start");
      setText(text, options.time(minute));
      // The times step aside for the one that is now.
      const mine = (text.textContent!.length * 7) / room;
      const from = now * (1 - wide);
      const left = i ? share - mine / 2 : share;
      const isUnder = !!options.progress && from < left + mine + 0.02 && from + wide > left - 0.02;
      text.toggleAttribute("data-away", isUnder);
    });
  };

  const wake = (): void => wakeDrawing(track);
  /** Zones come and go, and the page may make a row again. What is drawn moves over to the new one. */
  const look = (): void => {
    const before = parts.rests;
    parts = find();
    const next = collect();
    const moved = new Set<Element>();
    for (const [id, { row, pieces }] of next) {
      if (pieces && rows.get(id)?.pieces !== pieces) moved.add(pieces);
      if (rows.get(id)?.row !== row) dragOf(row);
    }
    if (parts.rests && parts.rests !== before) moved.add(parts.rests);
    rows = next;
    if (moved.size) {
      for (const holder of moved) holder.replaceChildren();
      for (const { zone, rect } of drawn.values()) {
        const holder = holderOf(zone);
        if (holder && moved.has(holder)) holder.append(rect);
      }
    }
    if (parts.knobs !== pulled) pullOn(parts.knobs);
  };
  startDrawing(track, {
    interval: 0,
    draw(delta) {
      const isBusy = move(delta);
      paint();
      return isBusy;
    },
    resize(w) {
      width = w;
    },
  });

  const refresh = (): void => {
    look();
    if (!line) {
      const { pump: next } = options.settings;
      // One that has just come stands where it is.
      if (next && !pump) {
        for (const which of ["goAt", "stopAt"] as const) limits[which] = { value: next[which], speed: 0 };
        line2 = [];
      }
      pump = next;
    }
    picture = read();
    // While a finger holds a lane the axis stays, or the end would run away from under it.
    goalSpan = held || line ? Math.max(goalSpan, picture.plan.end) : picture.span;
    wake();
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const hold = (what: { zone?: string; line?: "stopAt" | "goAt" }, isOver: boolean): void => {
    clearTimeout(timer);
    options.onHold?.(what);
    if (isOver) timer = setTimeout(() => options.onHold?.(null), STAYS);
  };

  /* Lanes */
  const most = (): number => options.most ?? 30;
  const drags = new Map<HTMLElement, Gesture>();
  const attachRow = (row: HTMLElement): Gesture => {
    const id = row.getAttribute("data-watering-row")!;
    let start = 0;
    let told = 0;
    let scale = 1;
    const zone = (): WateringZone => options.zones.find((one) => one.id === id)!;
    return attachDrag(row, {
      axis: "x",
      canStart: (event) => !controlIn(targetOf(event), row),
      canDrag: () => !options.isLocked && options.settings.season > 0,
      onStart() {
        start = zone().minutes;
        told = start;
        // Minutes for a pixel, as the axis is now.
        scale = span.value / (track.getBoundingClientRect().width || 1) / options.settings.season;
        row.toggleAttribute("data-held", true);
        hold({ zone: id }, false);
      },
      onMove({ x }) {
        const minutes = clamp(start + x * scale, 0, most());
        held = { zone: id, minutes };
        if (Math.round(minutes) !== told) {
          told = Math.round(minutes);
          tick(4);
          options.onMinutes?.(id, told, false);
        }
        refresh();
      },
      onEnd({ isCancelled }) {
        held = undefined;
        row.toggleAttribute("data-held", false);
        options.onMinutes?.(id, isCancelled ? start : told, true);
        hold({ zone: id }, true);
        refresh();
      },
    });
  };
  const dragOf = (row: HTMLElement): Gesture => {
    let drag = drags.get(row);
    if (!drag) drags.set(row, (drag = attachRow(row)));
    // The one under the finger goes on, also when its row was made again.
    if (!held)
      for (const [old, gesture] of drags)
        if (!old.isConnected) {
          gesture.destroy();
          drags.delete(old);
        }
    return drag;
  };

  /* The two lines of the pump */
  let pull: Gesture | undefined;
  let pulled: HTMLElement | null = null;
  const pullOn = (knobs: HTMLElement | null): void => {
    pull?.destroy();
    pull = undefined;
    pulled = knobs;
    if (!knobs) return;
    let near: "stopAt" | "goAt" = "goAt";
    let start = 0;
    let before: WateringPump | undefined;
    pull = attachDrag(knobs, {
      threshold: 3,
      canStart(event) {
        if (!pump) return false;
        const box = knobs.getBoundingClientRect();
        const place = ((event.clientY - box.top) / box.height) * 100;
        const places = knobPlaces(pump);
        near = Math.abs(place - places.goAt) < Math.abs(place - places.stopAt) ? "goAt" : "stopAt";
        return true;
      },
      onStart() {
        line = near;
        start = pump![near];
        before = pump;
        hold({ line }, false);
        refresh();
      },
      onMove({ y }) {
        const last = pump![near];
        // The lines take 76 percent of the height for 77.5 percent of the pressure.
        pump = movePressure(pump!, near, start - (y / knobs.getBoundingClientRect().height / 0.76) * (pump!.full ?? PRESSURE_FULL) * 0.775);
        if (pump[near] === last) return;
        tick(4);
        options.onPump?.(pump, false);
        refresh();
      },
      onEnd({ isCancelled }) {
        line = undefined;
        // The other line may have been pushed away: both go back.
        const last = isCancelled ? before! : pump!;
        options.onPump?.(last, true);
        hold({ line: near }, true);
        refresh();
      },
      onTap: () => hold({ line: near }, true),
    });
  };
  pullOn(parts.knobs);

  const self: WateringLanes = {
    refresh,
    press(event) {
      const target = targetOf(event);
      const row = target?.closest<HTMLElement>("[data-watering-row]");
      if (row) dragOf(row).press(event);
      else if (target?.closest("[data-watering-knobs]")) pull?.press(event);
    },
    key(event) {
      const target = event.target as Element;
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key] ?? 0;
      const step = event.shiftKey ? way * 5 : way;
      const id = target.getAttribute("data-watering-row");
      const which = target.getAttribute("data-watering-knob") as "stopAt" | "goAt" | null;
      if (id !== null) {
        if (event.key === "Enter" || event.key === " ") options.onOpen?.(id);
        else {
          const end = { Home: 0, End: most(), PageUp: 5, PageDown: -5 }[event.key];
          if ((!step && end === undefined) || options.isLocked) return;
          const now = Math.round(options.zones.find((one) => one.id === id)?.minutes ?? 0);
          const next = event.key === "Home" || event.key === "End" ? end! : now + (step || end!);
          options.onMinutes?.(id, clamp(next, 0, most()), true);
          hold({ zone: id }, true);
        }
      } else if (which && pump && step) {
        pump = movePressure(pump, which, pump[which] + step * 0.1);
        options.onPump?.(pump, true);
        hold({ line: which }, true);
      } else return;
      event.preventDefault();
      event.stopPropagation();
      refresh();
    },
    destroy() {
      clearTimeout(timer);
      for (const drag of drags.values()) drag.destroy();
      pull?.destroy();
      stopDrawing(track);
      lanes.delete(root);
    },
  };
  for (const { row } of rows.values()) dragOf(row);
  lanes.set(root, self);
  return self;
}

/** Place of a handle whose middle is at `place` percent. It is `KNOB` percent high. */
export const knobTransform = (place: number): string => `translateY(${(((place - KNOB / 2) / KNOB) * 100).toFixed(2)}%)`;
/** Of an element as large as the line of pressure: what is seen of it stands in its first corner. */
export const wateringDot = (share: number, place: number): string => `translate(${percent(share)}, ${place.toFixed(2)}%)`;
