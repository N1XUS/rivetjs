import { energyAt, type EnergyMoment } from "./moments.ts";

/** The box the day is drawn in. The page stretches it to the size of the element. */
export const ENERGY_DAY = { width: 960, height: 1000 } as const;

/** The curves of a stretch of time, each as the `d` of an SVG path. */
interface DayCurves {
  /** What the sun gives, as an area. */
  sun: string;
  /** What is used, as a line. */
  use: string;
}

/** The day under the picture. */
export interface EnergyDay {
  /** How far from the top the use is at a moment, 0 to 1. */
  y(at: number): number;
  /** Draws the day between two moments. */
  part(from: number, to: number): DayCurves;
}

/** What the home uses, with the car. */
const useOf = ({ home, car = 0 }: EnergyMoment): number => home + car;

/** The day under the picture: what the sun gives and what is used. */
export function energyDay(moments: readonly EnergyMoment[], from: number, to: number): EnergyDay {
  const most = Math.max(1, ...moments.map((moment) => Math.max(moment.sun ?? 0, useOf(moment)))) * 1.06;
  const { width, height } = ENERGY_DAY;
  /** How far from the top so much power is, 0 to 1. */
  const top = (value: number): number => Math.min(1, Math.max(0, 1 - value / most));
  /** Where a moment is in the box, from the left. */
  const x = (at: number): number => Math.round(((at - from) / (to - from || 1)) * width * 10) / 10;
  /** Where so much power is in the box, from the top. */
  const y = (value: number): number => Math.round(top(value) * height);

  return {
    y: (at) => top(useOf(energyAt(moments, at))),
    part(start, end) {
      if (!(end > start)) return { sun: "", use: "" };
      const inside = moments.filter(({ at }) => at > start && at < end);
      const [first, last] = [energyAt(moments, start), energyAt(moments, end)];
      // At the ends the curve is cut, also where the data begins later or ends earlier.
      const points = [{ ...first, at: start }, ...inside, { ...last, at: end }];
      /** The line through one value of every point. */
      const line = (value: (moment: EnergyMoment) => number): string =>
        points.map((moment) => `${x(moment.at)} ${y(value(moment))}`).join("L");
      return {
        sun: `M${x(start)} ${height}L${line(({ sun = 0 }) => sun)}L${x(end)} ${height}Z`,
        use: `M${line(useOf)}`,
      };
    },
  } satisfies EnergyDay;
}

/** Where the dot stands on the line of the day, never over its edge, in shares of its own size: it fills the day. The server writes the same. */
export const energyDotPlace = (share: number, y: number): string =>
  `translate3d(clamp(6px, ${(share * 100).toFixed(3)}%, 100% - 6px), ${(y * 100).toFixed(3)}%, 0)`;
