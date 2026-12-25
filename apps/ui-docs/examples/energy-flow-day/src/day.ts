import type { EnergyMoment } from "@rivetjs/ui/energy-flow";

const HOUR = 3_600_000;
/** Midnight in Kyiv. */
export const START = Date.UTC(2026, 11, 23, 22);
/** 15:10. */
export const NOW = START + 15.17 * HOUR;
export const ZONE = "Europe/Kyiv";

const bump = (hour: number, at: number, width: number) => Math.exp(-(((hour - at) / width) ** 2));

/** A day every ten minutes. Yours comes from the inverter, and from a forecast for the rest of the day. */
export const DAY: EnergyMoment[] = [];
let store = 3.1;
for (let i = 0; i <= 144; i++) {
  const hour = i / 6;
  const height = hour > 7.2 && hour < 17.4 ? Math.sin(((hour - 7.2) / 10.2) * Math.PI) ** 1.4 : 0;
  const sun = 5.1 * height * (1 - 0.45 * bump(hour, 11.2, 0.5) - 0.25 * bump(hour, 13.6, 0.3));
  const home = 0.42 + 1.5 * bump(hour, 7.4, 0.7) + 1.9 * bump(hour, 12.6, 0.5) + 2.5 * bump(hour, 19, 1.3) + 0.7 * bump(hour, 21.4, 0.8);
  const rest = sun - home;
  const battery = rest > 0 ? Math.min(rest, 2.8, Math.max(0, (10 - store) * 6)) : -Math.min(-rest, 3, Math.max(0, (store - 0.8) * 6));
  store += battery / 6;
  DAY.push({ at: START + hour * HOUR, sun, home, battery, store: store / 10 });
}
