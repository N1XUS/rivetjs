// The heating of the house: which pipe goes where, and what the water does. No drawing here, that is `layer.ts`.
import type { Box, Point } from "@rivetjs/cdk/home-plan";
import { batch, signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { beside, clamp, coil, longOf, smooth } from "./pipes.ts";

/** One way on one floor, or straight up to the next one. `start` and `end` count from the boiler. */
export interface Pipe {
  floor: string;
  start: number;
  end: number;
  warm: Point[];
  cool: Point[];
  zones: Zone[];
  up?: { at: Point; room: string };
}
export interface Radiator {
  box: Box;
  start: number;
  zone: Zone;
}
export interface Zone {
  room: string;
  floor: string;
  /** What the room has and what it should have, in degrees. */
  degrees: Signal<number>;
  target: Signal<number>;
  /** Somebody turned it off. */
  isShut: Signal<boolean>;
  /** Water runs. */
  isOpen: Signal<boolean>;
  coil: Point[] | undefined;
  radiators: Radiator[];
  path: Pipe[];
  /** From the boiler to the room, and inside of it. */
  far: number;
  long: number;
  /** How far the warm water has come, how warm it is, and what is left of the last time. */
  front: number;
  level: number;
  old: number;
  now: number;
}

/** Between the warm and the cool pipe. */
export const GAP = 1.9;
const SPEED = 430;
const START: Record<string, [now: number, target: number]> = {
  living: [20.6, 21.5],
  kitchen: [21, 21],
  study: [19.8, 21],
  bedroom: [18.7, 18.5],
  bath: [22.3, 23.5],
  kids: [20.2, 21],
  guest: [17.1, 16],
  studio: [19.3, 20.5],
  store: [17.4, 16],
};
const AWAY: Record<string, number> = { bedroom: 16, bath: 18, guest: 16, studio: 16, store: 16 };

export function createHeating() {
  const zones: Zone[] = [];
  const pipes: Pipe[] = [];
  const radiators: Radiator[] = [];

  /* Where everything lies */
  const pipe = (floor: string, start: number, line: Point[]): Pipe => {
    const one: Pipe = { floor, start, end: start + longOf(line), warm: beside(line, GAP), cool: beside(line, -GAP), zones: [] };
    pipes.push(one);
    return one;
  };
  const riser = (floor: string, start: number, at: Point, room: string): Pipe => {
    const one: Pipe = { floor, start, end: start + 48, warm: [], cool: [], zones: [], up: { at, room } };
    pipes.push(one);
    return one;
  };
  const zone = (room: string, floor: string, path: Pipe[], floorBox?: Box): Zone => {
    const [now, target] = START[room]!;
    const line = floorBox && coil(floorBox, 9.4);
    const one: Zone = {
      room,
      floor,
      degrees: signal(now),
      target: signal(target),
      isShut: signal(false),
      isOpen: signal(false),
      coil: line,
      radiators: [],
      path,
      far: path.at(-1)!.end,
      long: line ? longOf(line) : 0,
      front: 0,
      level: 0,
      old: 0,
      now,
    };
    for (const part of path) part.zones.push(one);
    zones.push(one);
    return one;
  };
  const radiator = (one: Zone, box: Box, start: number): void => {
    const added = { box, start, zone: one };
    radiators.push(added);
    one.radiators.push(added);
    one.long = Math.max(one.long, box[2] - box[0], box[3] - box[1]);
  };
  const from: Point = [279, 160];
  const up: Point = [261, 141];
  const g0 = pipe("ground", 0, [[279, 146], from]);
  const g1 = pipe("ground", g0.end, [from, [342, 160], [342, 126]]);
  const g2 = pipe("ground", g0.end, [from, [279, 212], [202, 212]]);
  const g3 = pipe("ground", g2.end, [
    [202, 212],
    [202, 126],
  ]);
  const g4 = pipe("ground", g2.end, [
    [202, 212],
    [70, 212],
    [70, 226],
  ]);
  const g5 = pipe("ground", g0.end, [from, [261, 160], up]);
  zone("kitchen", "ground", [g0, g1], [222, 34, 342 + GAP, 122]);
  zone("living", "ground", [g0, g2, g3], [18, 18, 202 + GAP, 122]);
  radiator(zone("study", "ground", [g0, g2, g4]), [40, 224, 88, 229], g4.end);

  const r0 = riser("ground", g5.end, up, "utility");
  const u0 = pipe("upstairs", r0.end, [up, [342, 141], [342, 114]]);
  const u1 = pipe("upstairs", r0.end, [up, [261, 172], [344, 172]]);
  const u2 = pipe("upstairs", r0.end, [up, [168, 141]]);
  const u3 = pipe("upstairs", u2.end, [
    [168, 141],
    [168, 13.5],
    [162, 13.5],
  ]);
  const u4 = pipe("upstairs", u3.end + 44, [
    [118, 13.5],
    [86, 13.5],
  ]);
  const u5 = pipe("upstairs", u2.end, [
    [168, 141],
    [138, 141],
    [138, 226.5],
    [104, 226.5],
  ]);
  zone("bath", "upstairs", [g0, g5, r0, u0], [200, 18, 342 + GAP, 110]);
  radiator(zone("guest", "upstairs", [g0, g5, r0, u1]), [344, 160, 349, 198], u1.end);
  const bedroom = zone("bedroom", "upstairs", [g0, g5, r0, u2, u3, u4]);
  radiator(bedroom, [118, 11, 162, 16], u3.end);
  radiator(bedroom, [42, 11, 86, 16], u4.end);
  radiator(zone("kids", "upstairs", [g0, g5, r0, u2, u5]), [40, 224, 104, 229], u5.end);

  const r1 = riser("upstairs", r0.end, up, "guest");
  const a0 = pipe("attic", r1.end, [up, [261, 167]]);
  const a1 = pipe("attic", a0.end, [
    [261, 167],
    [216, 167],
    [216, 61.5],
    [182, 61.5],
  ]);
  const a2 = pipe("attic", a0.end, [
    [261, 167],
    [261, 224],
  ]);
  radiator(zone("studio", "attic", [g0, g5, r0, r1, a0, a1]), [114, 59, 182, 64], a1.end);
  radiator(zone("store", "attic", [g0, g5, r0, r1, a0, a2]), [244, 224, 278, 229], a2.end);

  /* What the water does */
  const isOff = signal(false);
  /** Changes with every step: whoever draws the water reads it. */
  const steps = signal(0);
  const boiler = signal({ out: 31, back: 27, bar: 1.5 });
  let burn = 0;
  let out = 31;
  /** Seconds since the last change. Water that has run for a while is drawn standing still. */
  let calm = 0;
  const full = (one: Zone): number => 2 * one.far + one.long;
  const turn = (one: Zone, isOpen: boolean): void => {
    if (one.isOpen() === isOpen) return;
    one.isOpen.set(isOpen);
    if (!isOpen) return;
    if (one.front >= full(one) || !one.level) {
      one.old = one.front >= full(one) ? one.level : 0;
      one.front = 0;
    }
    one.level = 1;
    calm = 0;
    // Warm already up to where the ways part: only the rest has to come.
    for (const other of zones) {
      if (other === one || !other.isOpen()) continue;
      const shared = one.path.reduce((far, part) => (part.zones.includes(other) ? part.end : far), 0);
      one.front = Math.max(one.front, Math.min(shared, other.front));
    }
  };
  const decide = (): void => {
    for (const one of zones) {
      const may = !isOff() && !one.isShut();
      if (!one.isOpen() && may && one.now < one.target() - 0.04) turn(one, true);
      else if (one.isOpen() && (!may || one.now >= one.target() - 0.001)) turn(one, false);
    }
  };
  /** Counts time. `false` when nothing changes any more. */
  const step = (seconds: number): boolean =>
    batch(() => {
      const isOn = zones.some((one) => one.isOpen());
      calm += seconds;
      burn += ((isOn ? 1 : 0) - burn) * (1 - Math.exp(-seconds / (isOn ? 0.35 : 0.8)));
      out += ((isOn ? 55 : 31) - out) * (1 - Math.exp(-seconds / (isOn ? 4 : 6)));
      for (const one of zones) {
        if (one.isOpen()) {
          if (one.front < full(one)) {
            one.front += SPEED * seconds * (one.coil && one.front > one.far && one.front < one.far + one.long ? 1.5 : 1);
            calm = Math.min(calm, 1);
          }
          if (one.front > one.far) one.now = Math.min(one.target(), one.now + seconds * (one.coil ? 0.075 : 0.1));
        } else if (one.level) {
          one.level *= Math.exp(-seconds / 5);
          if (one.level < 0.015) one.level = one.front = one.old = 0;
        }
        one.old *= Math.exp(-seconds / 5);
        if (one.old < 0.015) one.old = 0;
        one.degrees.set(Math.round(one.now * 10) / 10);
      }
      decide();
      const next = { out: Math.round(out), back: Math.round(27 + (out - 31) * 0.55), bar: Math.round((1.5 + (out - 31) * 0.006) * 10) / 10 };
      const last = boiler();
      if (next.out !== last.out || next.back !== last.back || next.bar !== last.bar) boiler.set(next);
      const isBusy = isOn || burn > 0.01 || out > 31.6 || zones.some((one) => one.level > 0 || one.old > 0);
      // Nothing to draw once all is warm and still.
      if (isBusy) steps.set(steps() + 1);
      return isBusy;
    });
  const change = (run: () => void): void =>
    batch(() => {
      run();
      calm = 0;
      decide();
      steps.set(steps() + 1);
    });

  return {
    zones,
    pipes,
    radiators,
    isOff,
    steps,
    boiler,
    step,
    start: () => change(() => {}),
    zoneOf: (room: string | undefined): Zone | undefined => zones.find((one) => one.room === room),
    /** Rooms that are being heated, of one floor or of the house. */
    running: (floor?: string): number => zones.filter((one) => one.isOpen() && (floor === undefined || one.floor === floor)).length,
    aim: (one: Zone, target: number) =>
      change(() => {
        one.target.set(clamp(target, 5, 28));
        one.isShut.set(false);
        isOff.set(false);
      }),
    shut: (one: Zone) => change(() => one.isShut.set(!one.isShut())),
    switchOff: () => change(() => isOff.set(!isOff())),
    setAway: (isAway: boolean) =>
      change(() => {
        for (const one of zones) one.target.set(isAway ? (AWAY[one.room] ?? 17) : START[one.room]![1]);
      }),
    /** 0 to 1: how fast the drops are. */
    flow: (): number => (zones.some((one) => one.isOpen()) ? 1 - smooth((calm - 5) / 1.8) : 0),
    burn: (): number => burn,
    /** How warm the floor of a room is. */
    warmth: (one: Zone): number => Math.max(one.old, one.level * clamp((one.front - one.far) / Math.max(60, one.long), 0, 1)),
    /** The water in a pipe: what is warm all along, and how far the new water has come on both ways. */
    water(part: Pipe) {
      let [warm, head, cool, tail, level] = [0, 0, 0, part.end, 0];
      for (const one of part.zones) {
        const isFull = one.front >= full(one);
        warm = Math.max(warm, isFull || one.front >= part.end ? one.level : one.old);
        cool = Math.max(cool, isFull ? one.level : one.old);
        if (isFull) continue;
        if (one.front > part.start) [head, level] = [Math.max(head, one.front), Math.max(level, one.level)];
        const back = one.front - one.far - one.long;
        if (back > 0) [tail, level] = [Math.min(tail, one.far - back), Math.max(level, one.level)];
      }
      const share = (at: number): number => clamp((at - part.start) / (part.end - part.start), 0, 1);
      return { warm, cool, level, head: share(head), tail: share(tail) };
    },
  };
}
export type Heating = ReturnType<typeof createHeating>;
