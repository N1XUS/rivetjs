import type { EnergyMoment } from "./moments.ts";

/** A way power can take, from one place to another. */
export type EnergyStream =
  | "sunBattery"
  | "sunHome"
  | "sunGrid"
  | "batteryHome"
  | "batteryGrid"
  | "gridHome"
  | "gridBattery"
  | "homeCar";

/** How much power takes each way, in kilowatts. */
export type EnergyFlows = Record<EnergyStream, number>;

/** All ways, in the order they are drawn: later ones lie over earlier ones. */
export const ENERGY_STREAMS: readonly EnergyStream[] = [
  "sunBattery",
  "sunGrid",
  "sunHome",
  "batteryGrid",
  "gridBattery",
  "batteryHome",
  "gridHome",
  "homeCar",
];

/** Which way the power takes: the sun runs the home first, then fills the battery, the rest is sold; the battery helps before the grid does. */
export function energyFlows({ sun = 0, battery = 0, home, car = 0 }: EnergyMoment): EnergyFlows {
  const use = Math.max(0, home) + Math.max(0, car);
  const light = Math.max(0, sun);
  const charge = Math.max(0, battery);
  const give = Math.max(0, -battery);
  const sunHome = Math.min(light, use);
  const sunBattery = Math.min(light - sunHome, charge);
  const batteryHome = Math.min(use - sunHome, give);
  return {
    sunHome,
    sunBattery,
    sunGrid: light - sunHome - sunBattery,
    batteryHome,
    batteryGrid: give - batteryHome,
    gridHome: use - sunHome - batteryHome,
    gridBattery: charge - sunBattery,
    homeCar: Math.max(0, car),
  };
}

/** What crosses the meter: above zero it is bought. */
export const energyGrid = (moment: EnergyMoment, flows: EnergyFlows = energyFlows(moment)): number =>
  moment.grid ?? flows.gridHome + flows.gridBattery - flows.sunGrid - flows.batteryGrid;
