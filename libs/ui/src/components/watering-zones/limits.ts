/** The smallest and the largest value of a stepper. */
export type Limit = readonly [min: number, max: number];

/** The steppers that can be given other ends. */
export type LimitName = "season" | "gap" | "rest" | "soak";

/** How far the steppers go when the app says nothing. Only the season is no time in minutes. */
export const DEFAULT_LIMITS: Record<LimitName, Limit> = {
  season: [0.1, 2],
  gap: [0, 60],
  rest: [1, 60],
  soak: [1, 60],
};
