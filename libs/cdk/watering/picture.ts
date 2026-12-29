// The evening as a picture: one lane for each zone, the rests of the pump behind them, its pressure below. In shares of the width and the
// height, so the server draws the same as the browser at any size.
import { planWatering, PRESSURE_FULL, pressureAt, type WateringOptions, type WateringPlan, type WateringPump } from "./plan.ts";

export interface WateringPiece {
  /** Zone and number of the piece, or `:0` for a rest of the pump. */
  key: string;
  zone: string | undefined;
  /** Minutes. */
  from: number;
  to: number;
}

/** The shortest evening that is shown, in minutes. */
const SHORTEST = 45;
/** Points of the line of pressure. */
export const PRESSURE_POINTS = 132;
export const PRESSURE_VIEW = { width: PRESSURE_POINTS, height: 100 } as const;

/** Minutes the axis has. */
export const wateringSpan = ({ end }: Pick<WateringPlan, "end">): number => Math.max(SHORTEST, end * 1.05);

export function wateringPieces({ steps }: Pick<WateringPlan, "steps">): WateringPiece[] {
  const count: Record<string, number> = {};
  return steps.map(({ zone, from, to }) => {
    const id = zone ?? "";
    const n = (count[id] = (count[id] ?? -1) + 1);
    return { key: `${id}:${n}`, zone, from, to };
  });
}

/** Height of a pressure, in percent from the top. */
export const pressurePlace = (pressure: number, { full = PRESSURE_FULL }: Pick<WateringPump, "full">): number =>
  12 + ((full * 1.025 - pressure) / (full * 0.775)) * 76;
/** Pressure at every point of the line. */
export const pressureLine = (plan: WateringPlan, span: number, pump: WateringPump): number[] =>
  Array.from({ length: PRESSURE_POINTS + 1 }, (_, i) => pressureAt(plan, (i / PRESSURE_POINTS) * span, pump));
export const pressurePath = (line: readonly number[], pump: WateringPump): string =>
  line.map((pressure, i) => `${i ? "L" : "M"}${i} ${pressurePlace(pressure, pump).toFixed(2)}`).join("");

/** Of the height of the pump: what a handle takes, and how far two of them stay apart. */
export const KNOB = 27;
/** Where both handles stand, in percent from the top to their middle: at their lines, but never on each other. */
export function knobPlaces(pump: Pick<WateringPump, "stopAt" | "goAt" | "full">): { goAt: number; stopAt: number } {
  const [high, low] = [pressurePlace(pump.goAt, pump), pressurePlace(pump.stopAt, pump)];
  const middle = Math.min(100 - KNOB, Math.max(KNOB, (high + low) / 2));
  const apart = Math.max(low - high, KNOB + 1) / 2;
  return { goAt: middle - apart, stopAt: middle + apart };
}

/** Lines keep this much space, in bar: closer, and the pump would switch all the time. */
export const PRESSURE_GAP = 0.4;
/** How far each line can go, in bar. */
export function pressureLimits({ full = PRESSURE_FULL }: Pick<WateringPump, "full">): Record<"stopAt" | "goAt", readonly [min: number, max: number]> {
  const [low, high] = [full * 0.3, full * 0.9].map((value) => Math.round(value * 10) / 10) as [number, number];
  const round = (value: number): number => Math.round(value * 10) / 10;
  return { stopAt: [low, round(high - PRESSURE_GAP)], goAt: [round(low + PRESSURE_GAP), high] };
}
/** The other line moves away when one is pushed into it. */
export function movePressure(pump: WateringPump, which: "stopAt" | "goAt", to: number): WateringPump {
  const limits = pressureLimits(pump);
  const round = (value: number): number => Math.round(value * 10) / 10;
  const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
  if (which === "goAt") {
    const goAt = round(clamp(to, ...limits.goAt));
    return { ...pump, goAt, stopAt: Math.min(pump.stopAt, round(goAt - PRESSURE_GAP)) };
  }
  const stopAt = round(clamp(to, ...limits.stopAt));
  return { ...pump, stopAt, goAt: Math.max(pump.goAt, round(stopAt + PRESSURE_GAP)) };
}

const EVERY = [15, 30, 60, 120, 240, 480] as const;
/** Minutes that get a time under them, from the first on: at most four, so that they fit on a phone, and the last not at the very end. */
export function wateringMarks(span: number): number[] {
  const every = EVERY.find((minutes) => span / minutes < 3.4) ?? 720;
  return Array.from({ length: Math.floor((span * 0.97) / every) + 1 }, (_, i) => i * every);
}

export interface WateringPicture {
  plan: WateringPlan;
  span: number;
  pieces: readonly WateringPiece[];
}
export function wateringPicture(options: WateringOptions): WateringPicture {
  const plan = planWatering(options);
  return { plan, span: wateringSpan(plan), pieces: wateringPieces(plan) };
}
