import { clamp, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import { mixRgb, toneRgb } from "../light-tone/index.tsx";
import type { LightTone, Rgb } from "../light-tone/index.tsx";
import type { HomeDevice } from "./devices.ts";
import { idsOf, keepOnly } from "./keep-by-id.ts";
import type { DeviceMark, HomeMoment, LampLight } from "./painter/types.ts";
import type { HomePlanShape } from "./plan.ts";
import { levelOf } from "./states.ts";
import type { HomeDeviceValue, HomePlanStates } from "./states.ts";

/** How fast a lamp gets brighter: this share of the rest in a second, again and again. */
const BRIGHTEN = 13;
/** How fast a lamp changes its color, in the same way. */
const RECOLOR = 12;
/** How fast the daylight changes, in the same way. */
const DAWN = 4;
/** How far a blind moves in a second. */
const BLIND = 0.62;
const SWING = { stiffness: 160, damping: 17 };
/** A number this close to its goal is there. */
const CLOSE = 0.004;

/** The light of a lamp with the way it is on. */
interface LampRun extends LampLight {
  /** The colors the lamp is on its way to. */
  goal: readonly Rgb[] | undefined;
  /** The last tone as text, to notice another one. */
  tone: string;
}

/** What the values are read from, again and again. */
interface ValueSources {
  /** What is true, asked and unanswered, by the id of the device. */
  readonly states: HomePlanStates;
  /** How much sun comes through the windows, 0 to 1. @default 1 */
  readonly daylight?: number | undefined;
}

/** Everything in a home that has a value and moves to it. One plan or all floors of a house: ids are what counts. */
export interface HomeValues {
  /** Takes everything the plan names. What is new stands as it is, without a way there. */
  take(plan: Pick<HomePlanShape, "lamps" | "blinds" | "doors">, devices: readonly HomeDevice[]): void;
  /** Reads the states of the app again. */
  update(): void;
  /** Moves everything that is not a spring by one step. `true` while something is on its way. */
  step(delta: number): boolean;
  /** The springs of the doors, which move by themselves. */
  springs(): SpringValue[];
  /** All values at this moment, in the same objects every time. */
  now(): Pick<HomeMoment, "lamps" | "blinds" | "doors" | "marks" | "daylight">;
}

/** Creates the values of one home. It knows nothing before the first `take`. */
export function createHomeValues(sources: ValueSources): HomeValues {
  const lamps: Record<string, LampRun> = {};
  const blinds: Record<string, number> = {};
  const marks: Record<string, DeviceMark> = {};
  const swings: Record<string, SpringValue> = {};
  const doors: Record<string, number> = {};
  /** Where the doors were told to go the last time. */
  const doorGoals: Record<string, number> = {};
  let daylight = sources.daylight ?? 1;

  /** What a device does now, as the app tells it. */
  const valueOf = (id: string): HomeDeviceValue | undefined => sources.states[id]?.value;
  /** How far a blind should be open. One without a state is. */
  const blindGoal = (id: string): number => (valueOf(id) === undefined ? 1 : levelOf(valueOf(id)));

  /** Creates a lamp that stands as it is. */
  const createLamp = (id: string): LampRun => {
    const tone = toneOf(valueOf(id));
    const colors = tone && threeColors(tone);
    const level = levelOf(valueOf(id));
    return {
      level,
      colors,
      goal: colors,
      tone: JSON.stringify(tone),
      version: 0,
      isAsked: false,
      isLost: false,
    };
  };

  /** Writes whether a device was asked and whether it answered. */
  const readAnswer = (id: string, into: Pick<DeviceMark, "isAsked" | "isLost">): void => {
    const state = sources.states[id];
    into.isAsked = state?.asked !== undefined;
    into.isLost = !into.isAsked && !!state?.isUnanswered;
  };

  /** Sends a lamp to another color when its tone has changed. */
  const readTone = (id: string, lamp: LampRun): void => {
    const tone = toneOf(valueOf(id));
    const text = JSON.stringify(tone);
    if (text === lamp.tone) return;
    lamp.tone = text;
    lamp.goal = tone && threeColors(tone);
    // From the light of the plan to a color of its own there is nothing to mix.
    lamp.colors ??= lamp.goal;
    lamp.version++;
  };

  /** Sends a door on its way when it was opened or closed. */
  const swingDoor = (id: string, swing: SpringValue): void => {
    const goal = levelOf(valueOf(id));
    if (doorGoals[id] === goal) return;
    doorGoals[id] = goal;
    swing.to(goal, SWING);
  };

  /** Moves the color of a lamp by one step. Returns whether it was on its way. */
  const stepColor = (lamp: LampRun, delta: number): boolean => {
    const { goal, colors } = lamp;
    if (goal === colors) return false;
    const share = 1 - Math.exp(-RECOLOR * delta);
    const next = goal && colors?.map((color, i) => mixRgb(color, goal[i]!, share));
    lamp.colors = !next || isSameColors(next, goal) ? goal : next;
    lamp.version++;
    return true;
  };

  /** Moves the light and the colors of all lamps. Returns whether one of them is on its way or waits for an answer. */
  const stepLamps = (delta: number): boolean => {
    let isBusy = false;
    for (const id in lamps) {
      const lamp = lamps[id]!;
      const goal = levelOf(valueOf(id));
      const isThere = isClose(lamp.level, goal);
      lamp.level = approach(lamp.level, goal, BRIGHTEN * delta);
      const isRecolored = stepColor(lamp, delta);
      if (!isThere || isRecolored || lamp.isAsked) isBusy = true;
    }
    return isBusy;
  };

  /** Moves all blinds, each at the same speed. Returns whether one of them is on its way. */
  const stepBlinds = (delta: number): boolean => {
    let isBusy = false;
    for (const id in blinds) {
      const way = blindGoal(id) - blinds[id]!;
      const isThere = Math.abs(way) < 0.001;
      blinds[id] = isThere ? blindGoal(id) : blinds[id]! + clamp(way, -BLIND * delta, BLIND * delta);
      if (!isThere) isBusy = true;
    }
    return isBusy;
  };

  /** Brings the marks of blinds and doors that were asked or lost, and takes them away again. */
  const stepMarks = (delta: number): boolean => {
    let isBusy = false;
    for (const id in marks) {
      const mark = marks[id]!;
      const goal = mark.isAsked || mark.isLost ? 1 : 0;
      if (mark.isAsked || !isClose(mark.share, goal)) isBusy = true;
      mark.share = approach(mark.share, goal, BRIGHTEN * delta);
    }
    return isBusy;
  };

  const values: HomeValues = {
    take(plan, devices) {
      const doorIds = idsOf(plan.doors);
      keepOnly(doorGoals, doorIds, (id) => levelOf(valueOf(id)));
      /** Creates the spring of a door, which stands as the door does. */
      const createSwing = (id: string): SpringValue => springValue(doorGoals[id]!, { precision: 0.02 });
      keepOnly(swings, doorIds, createSwing, (spring) => spring.stop());
      keepOnly(doors, doorIds, () => 0);
      keepOnly(lamps, idsOf(plan.lamps), createLamp);
      keepOnly(blinds, idsOf(plan.blinds), blindGoal);
      const marked = idsOf(devices.filter(({ kind }) => kind !== "lamp"));
      keepOnly(marks, marked, () => ({ share: 0, isAsked: false, isLost: false }));
    },
    update() {
      for (const [id, lamp] of Object.entries(lamps)) {
        readTone(id, lamp);
        readAnswer(id, lamp);
      }
      for (const [id, mark] of Object.entries(marks)) readAnswer(id, mark);
      for (const id in swings) swingDoor(id, swings[id]!);
    },
    step(delta) {
      const areLampsBusy = stepLamps(delta);
      const areBlindsBusy = stepBlinds(delta);
      const areMarksBusy = stepMarks(delta);
      const sun = sources.daylight ?? 1;
      const isSunBusy = !isClose(daylight, sun);
      daylight = approach(daylight, sun, DAWN * delta);
      return areLampsBusy || areBlindsBusy || areMarksBusy || isSunBusy;
    },
    springs: () => Object.values(swings),
    now() {
      for (const id in swings) doors[id] = swings[id]!.get();
      return { lamps, blinds, doors, marks, daylight };
    },
  };
  return values;
}

/** Whether a number is so close to its goal that it counts as there. */
const isClose = (from: number, to: number): boolean => Math.abs(to - from) < CLOSE;

/** Goes a share of the way, and all of it once it is close. */
const approach = (from: number, to: number, share: number): number =>
  isClose(from, to) ? to : from + (to - from) * (1 - Math.exp(-share));

/** The tone of a light, nothing for a lamp that only says how bright it is. */
const toneOf = (value: HomeDeviceValue | undefined): LightTone | undefined =>
  typeof value === "object" ? value.tone : undefined;

/** The colors of a tone, always three: a lamp may change from one color to a gradient. */
function threeColors(tone: LightTone): readonly Rgb[] {
  const colors = toneRgb(tone);
  return colors.length === 3 ? colors : [colors[0]!, colors[0]!, colors[0]!];
}

/** Whether colors are so close to others that nobody sees a difference. */
const isSameColors = (colors: readonly Rgb[], others: readonly Rgb[] | undefined): boolean =>
  colors.every((color, i) => color.every((part, k) => Math.abs(part - others![i]![k]!) < 1.5));
