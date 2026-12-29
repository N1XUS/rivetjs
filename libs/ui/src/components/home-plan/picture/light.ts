import { levelOf, lightShape, sunShape } from "@rivetjs/cdk/home-plan";
import type { HomeLamp, HomePlanShape, HomePlanStates, Line } from "@rivetjs/cdk/home-plan";
import { toneRgb } from "@rivetjs/cdk/light-tone";
import type { Rgb } from "@rivetjs/cdk/light-tone";

import { pathOf } from "./shapes.ts";

/** A lamp that is on, with the light it gives. */
export interface LitLamp extends HomeLamp {
  /** How bright it is, 0 to 1. */
  level: number;
  /** The color of its light, `undefined` for the one of the home. */
  color: Rgb | undefined;
  /** What its light reaches, as an SVG path. */
  shape: string;
}

/** A window, with a blind or without. */
export interface PictureWindow {
  /** The part of a wall that is glass. */
  line: Line;
  /** How far its blind is open, 0 to 1. */
  open: number;
}

/** The sun on the floor behind one window. */
export type SunRay = NonNullable<ReturnType<typeof sunShape>> & Pick<PictureWindow, "open">;

/** All lamps that are on. One gradient cannot fall off and change its color: the middle color stands for all three. */
export const litLamps = (plan: HomePlanShape, states: HomePlanStates): LitLamp[] =>
  (plan.lamps ?? []).flatMap((lamp) => {
    const value = states[lamp.id]?.value;
    const level = levelOf(value);
    if (level <= 0.004) return [];
    const tones = typeof value === "object" ? toneRgb(value.tone) : undefined;
    const color = tones && (tones[1] ?? tones[0]);
    return [{ ...lamp, level, color, shape: pathOf(lightShape(plan.walls, ...lamp.at)) }];
  });

/** All windows, first those without a blind. A blind nobody knows anything about is open. */
export const windowsOf = (plan: HomePlanShape, states: HomePlanStates): PictureWindow[] => [
  ...(plan.windows ?? []).map((line) => ({ line, open: 1 })),
  ...(plan.blinds ?? []).flatMap((blind) => {
    const value = states[blind.id]?.value;
    return blind.windows.map((line) => ({ line, open: value === undefined ? 1 : levelOf(value) }));
  }),
];

/** The sun behind all windows it comes through. */
export const sunRays = (plan: HomePlanShape, windows: readonly PictureWindow[], daylight: number): SunRay[] =>
  windows.flatMap(({ line, open }) => {
    const sun = daylight > 0 ? sunShape(plan, line, open) : undefined;
    return sun ? [{ ...sun, open }] : [];
  });

/** Whether a device did not answer and was not asked again. */
export const isLost = (states: HomePlanStates, id: string): boolean => {
  const state = states[id];
  return !!state?.isUnanswered && state.asked === undefined;
};
