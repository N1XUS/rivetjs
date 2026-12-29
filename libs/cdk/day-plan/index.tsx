// `@rivetjs/cdk/day-plan`: what a thermostat, a blind or a lamp is meant to do through the day. Plain functions on plain data; hours are
// numbers, 17.5 is half past five.

/** From `at` on the value is `value`, until the next step. */
export interface DayStep {
  /** Hour of the day, 0 to 24. */
  at: number;
  value: number;
  /** What it is for: "for the night". */
  name?: string;
}

const sorted = (plan: readonly DayStep[]): readonly DayStep[] => [...plan].sort((a, b) => a.at - b.at);

/** The step that holds at `hour`. Before the first one of the day it is the last one of the day before. */
export const stepAt = (plan: readonly DayStep[], hour: number): DayStep | undefined => {
  const steps = sorted(plan);
  return steps.findLast((step) => step.at <= hour) ?? steps.at(-1);
};

/** The next change after `hour`, tomorrow's first one after the last of today. */
export const nextStep = (plan: readonly DayStep[], hour: number): DayStep | undefined => {
  const steps = sorted(plan);
  return steps.find((step) => step.at > hour) ?? steps[0];
};

/** The value of the plan at `hour`, when `value` was set by hand at `now`: that holds until the next change. */
export const plannedAt = (plan: readonly DayStep[], hour: number, now: number, value: number): number => {
  const next = nextStep(plan, now);
  if (!next) return value;
  const isByHand = next.at > now ? hour >= now && hour < next.at : hour >= now || hour < next.at;
  return isByHand ? value : stepAt(plan, hour)!.value;
};

/** The hour of a date in the time zone of the device: 17.5. */
export const hourOf = (date: Date): number => date.getHours() + date.getMinutes() / 60;

/** 17.5 as "17:30". */
export const clockText = (hour: number): string => {
  const minutes = Math.round(hour * 60) % 1440;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};
