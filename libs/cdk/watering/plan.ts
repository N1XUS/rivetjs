// What a watering controller will do tonight, worked out before it does it: zones one after the other, long zones in parts with time for
// the ground to soak, pauses between them, and a pump that has to rest when its pressure falls. Pure functions: the server draws the
// same forecast as the browser, and the steps that forecast are the steps that go on from what really happened.

export interface WateringZone {
  id: string;
  name: string;
  /** Water it gets in a normal season, in minutes. `0`: off. */
  minutes: number;
  /** The longest it runs at once, in minutes. Left out or longer than `minutes`: all at once. */
  portion?: number;
  /** Minutes the ground soaks between two portions. Other zones may run meanwhile. @default 10 */
  soak?: number;
  /** Pressure the pump would settle at while this zone runs, in bar. Only with a `pump`. */
  pressure?: number;
  /** Litres per minute. */
  flow?: number;
}

/** A pump that has a pressure sensor. */
export interface WateringPump {
  /** It stops at this pressure, in bar, and goes on at that one. The space between them keeps it from switching all the time. */
  stopAt: number;
  goAt: number;
  /** It rests for at least this many minutes. */
  rest: number;
  /** Pressure when nothing runs, in bar. @default 4 */
  full?: number;
  /** How fast pressure falls and comes back: minutes for about two thirds of the way. @default 10 and 4 */
  falls?: number;
  rises?: number;
  /** When it has not come back after this many minutes, watering ends: the well is dry. @default 15 */
  giveUpAfter?: number;
}

export interface WateringSettings {
  /** Minutes without water between two zones. */
  gap: number;
  /** Of the minutes of every zone, `1` for a normal season. */
  season: number;
  /** Without it there is no pressure anywhere, and pauses go by time alone. */
  pump?: WateringPump;
}

/** From when to when, in minutes since the start. */
export interface WateringStep {
  /** The zone that gets water, or none while the pump rests. */
  zone?: string;
  from: number;
  to: number;
}

/** Where watering is. A controller reports it; `planWatering` goes on from there. */
export interface WateringProgress {
  /**
   * - `water`: `zone` gets water. - `pause`: between two zones, or all of them soak. - `rest`: the pump rests, `zone` goes on after it.
   * - `stopped`: somebody stopped it. - `failed`: the pump did not come back. - `done`.
   */
  state: "water" | "pause" | "rest" | "stopped" | "failed" | "done";
  /** Minutes since the start. */
  at: number;
  /** When this state began. Of `failed`: when the pump began to rest and never came back. */
  since: number;
  zone?: string;
  /** Minutes of water every zone still needs. */
  left: Readonly<Record<string, number>>;
  /** Minutes the zone still runs before it soaks. */
  portion?: number;
  /** Until when a zone soaks. */
  soaked?: Readonly<Record<string, number>>;
  /** What has happened. */
  steps: readonly WateringStep[];
  /** Measured pressure: minute, bar. The last one is now. */
  pressures?: readonly (readonly [minute: number, bar: number])[];
}

export interface WateringOptions {
  zones: readonly WateringZone[];
  settings: WateringSettings;
  /** Where it is now. Left out, it has not begun. */
  progress?: WateringProgress | undefined;
  /** The zone a finger holds: its minutes are not rounded, so its end stays under the finger. */
  held?: string | undefined;
}

export interface WateringPlan extends WateringProgress {
  /** It ends here, in minutes since the start. */
  end: number;
  /** Minutes of water every zone gets in this season. */
  needs: Readonly<Record<string, number>>;
  /** Litres of the whole plan, as far as zones know their flow. */
  litres: number;
  /** How often the pump has to rest. */
  rests: number;
}

/** A tenth of a second: less than this is no time. */
const NOTHING = 0.002;
/** No garden needs more steps. */
const MOST = 2000;
export const PRESSURE_FULL = 4;

/** Minutes a zone gets in this season: whole ones, because controllers count so. */
export const wateringMinutes = (zone: WateringZone, { season }: Pick<WateringSettings, "season">): number => Math.max(0, Math.round(zone.minutes * season));
const needOf = (zone: WateringZone, { settings, held }: Pick<WateringOptions, "settings" | "held">): number =>
  zone.id === held ? Math.max(0, zone.minutes * settings.season) : wateringMinutes(zone, settings);
/** Minutes at once, `Infinity` for all of them. */
const portionOf = (zone: WateringZone): number => (zone.portion && zone.portion > 0 ? zone.portion : Infinity);

const pressureNow = (progress: WateringProgress, pump: WateringPump): number => progress.pressures?.at(-1)?.[1] ?? pump.full ?? PRESSURE_FULL;
/** Pressure after some minutes on the way to `goal`. */
const along = (from: number, goal: number, minutes: number, pace: number): number => goal + (from - goal) * Math.exp(-minutes / pace);
/** Minutes until it is at `to`; `Infinity` when it never gets there. */
const until = (from: number, goal: number, to: number, pace: number): number => {
  if (from === to) return 0;
  const share = (from - goal) / (to - goal);
  return share > 1 ? pace * Math.log(share) : Infinity;
};

export function startWatering(options: Pick<WateringOptions, "zones" | "settings" | "held">): WateringProgress {
  const { zones, settings } = options;
  const left = Object.fromEntries(zones.map((zone) => [zone.id, needOf(zone, options)]));
  return {
    state: zones.some(({ id }) => left[id]! > 0) ? "pause" : "done",
    at: 0,
    since: 0,
    left,
    steps: [],
    ...(settings.pump ? { pressures: [[0, settings.pump.full ?? PRESSURE_FULL]] as const } : {}),
  };
}

/**
 * `minutes` further. The next event is worked out, not searched in small steps, so a pause begins exactly when the pressure is there.
 * Also a simulation of a controller, for a demo or a test.
 */
export function runWatering(options: WateringOptions, minutes: number): WateringProgress {
  const { zones, settings, progress } = options;
  const start = progress ?? startWatering(options);
  if (start.state === "done" || start.state === "failed") return start;
  const { pump } = settings;
  const end = start.at + minutes;
  const left: Record<string, number> = { ...start.left };
  const soaked: Record<string, number> = { ...start.soaked };
  const steps: WateringStep[] = start.steps.map((step) => ({ ...step }));
  const pressures = pump ? [...(start.pressures ?? [[start.at, pump.full ?? PRESSURE_FULL] as const])] : undefined;
  let { at, since, zone, portion } = start;
  let state = start.state as WateringProgress["state"];
  const isOver = (): boolean => state === "done" || state === "failed";
  let pressure = pump ? pressureNow(start, pump) : 0;
  const full = pump?.full ?? PRESSURE_FULL;
  const falls = pump?.falls ?? 10;
  const rises = pump?.rises ?? 4;
  // Without space between the lines it would switch on and off for ever.
  const goAt = pump ? Math.max(pump.goAt, pump.stopAt + 0.1) : 0;

  const enter = (next: WateringProgress["state"]): void => {
    state = next;
    since = at;
  };
  /** Time passes; pressure is on its way to `goal`. */
  const pass = (span: number, goal: number, pace: number): void => {
    if (pressures) {
      const from = pressure;
      // A point about every minute is enough for a round line.
      const count = Math.max(1, Math.ceil(Math.min(span, 240)));
      for (let i = 1; i <= count; i++) pressures.push([at + (span * i) / count, along(from, goal, (span * i) / count, pace)]);
      pressure = along(from, goal, span, pace);
    }
    at += span;
  };
  /** The step that goes on, or a new one. */
  const write = (id: string | undefined, from: number): void => {
    const last = steps.at(-1);
    if (last && last.zone === id && Math.abs(last.to - from) < NOTHING) last.to = at;
    else if (at - from > NOTHING) steps.push(id === undefined ? { from, to: at } : { zone: id, from, to: at });
  };
  const needs = ({ id }: WateringZone): boolean => (left[id] ?? 0) > NOTHING;

  for (let i = 0; i < MOST && at < end - 1e-9; i++) {
    if (state === "stopped") {
      since = at - settings.gap;
      state = "pause";
    }
    if (state === "pause") {
      if (!zones.some(needs)) {
        enter("done");
        break;
      }
      // The first zone waits for nobody.
      const isFree = !steps.length || at >= since + settings.gap - NOTHING;
      const waits = zones.filter(needs).map(({ id }) => soaked[id] ?? 0);
      const next = isFree ? zones.find((one) => needs(one) && (soaked[one.id] ?? 0) <= at + NOTHING) : undefined;
      if (next) {
        // Somebody stopped it in the middle of a portion.
        if (next.id !== zone || !portion) portion = portionOf(next);
        zone = next.id;
        enter("water");
        continue;
      }
      const wake = isFree ? Math.min(...waits.filter((time) => time > at)) : since + settings.gap;
      pass(Math.min(wake, end) - at, full, rises);
      continue;
    }
    const current = zones.find(({ id }) => id === zone);
    if (state === "rest" && pump) {
      const from = at;
      const back = Math.max(since + pump.rest, at + (pressure >= goAt ? 0 : until(pressure, full, goAt, rises)));
      const stop = Math.min(Math.max(back, at), since + Math.max(pump.giveUpAfter ?? 15, pump.rest), end);
      pass(stop - at, full, rises);
      write(undefined, from);
      if (at >= back - NOTHING) enter("water");
      else if (at < end - 1e-9) state = "failed"; // `since` stays: there the pressure went away.
      if (isOver()) break;
      continue;
    }
    if (!current || !needs(current)) {
      enter("pause");
      continue;
    }
    const from = at;
    const goal = current.pressure ?? full;
    const low = pump ? (pressure <= pump.stopAt ? 0 : until(pressure, goal, pump.stopAt, falls)) : Infinity;
    const span = Math.min(left[current.id]!, portion ?? Infinity, low, end - at);
    pass(span, goal, falls);
    left[current.id] = left[current.id]! - span;
    portion = (portion ?? Infinity) - span;
    write(current.id, from);
    if (left[current.id]! <= NOTHING) {
      left[current.id] = 0;
      portion = undefined;
      enter(zones.some(needs) ? "pause" : "done");
      if (isOver()) break;
    } else if (portion <= NOTHING) {
      portion = undefined;
      soaked[current.id] = at + (current.soak ?? 10);
      enter("pause");
    } else if (span >= low - NOTHING) enter("rest");
  }
  return {
    state,
    at,
    since,
    left,
    soaked,
    steps,
    ...(zone === undefined ? {} : { zone }),
    ...(portion === undefined || portion === Infinity ? {} : { portion }),
    ...(pressures ? { pressures } : {}),
  };
}

/** The whole evening as it will go: what has happened, then what comes. */
export function planWatering(options: WateringOptions): WateringPlan {
  const { zones, settings, progress } = options;
  const done = runWatering(options, 1e6);
  const needs = Object.fromEntries(zones.map((zone) => [zone.id, needOf(zone, options)]));
  const last = done.steps.at(-1)?.to ?? 0;
  return {
    ...done,
    end: done.state === "failed" ? done.at : Math.max(last, progress?.at ?? 0),
    needs,
    litres: zones.reduce((sum, zone) => sum + needs[zone.id]! * (zone.flow ?? 0), 0),
    rests: done.steps.filter((step) => step.zone === undefined).length,
  };
}

/** Pressure at a minute of the plan. After its end it goes back to rest. */
export function pressureAt({ pressures = [] }: Pick<WateringProgress, "pressures">, minute: number, pump: WateringPump): number {
  const full = pump.full ?? PRESSURE_FULL;
  const last = pressures.at(-1);
  if (!last) return full;
  if (minute >= last[0]) return along(last[1], full, minute - last[0], pump.rises ?? 4);
  let [low, high] = [0, pressures.length - 1];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (pressures[middle]![0] <= minute) low = middle;
    else high = middle;
  }
  const [a, b] = [pressures[low]!, pressures[high]!];
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (minute - a[0]) / (b[0] - a[0] || 1)));
}
