import type { EnergyMoment } from "@rivetjs/ui/energy-flow";

export const HOUR = 3_600_000;
/** Midnight in Kyiv. */
export const START = Date.UTC(2026, 5, 11, 21);
export const NOW = START + 14 * HOUR;

const HOME = [0.4, 0.4, 0.3, 0.3, 0.4, 0.6, 1.2, 1.8, 0.9, 0.6, 0.6, 0.7, 1.5, 0.9, 0.6, 0.6, 0.8, 1.4, 2.4, 2.8, 2.1, 1.3, 0.8, 0.5, 0.4];
/** The battery takes what is left of the sun and gives it back in the evening. */
export const DAY: EnergyMoment[] = HOME.map((home, hour) => {
  const sun = Math.max(0, 5.2 * Math.sin(((hour - 5) / 16) * Math.PI));
  return {
    at: START + hour * HOUR,
    home,
    sun,
    battery: Math.max(-2, Math.min(2.4, sun - home)),
    store: 0.3 + 0.6 * Math.max(0, Math.sin(((hour - 8) / 18) * Math.PI)),
  };
});
