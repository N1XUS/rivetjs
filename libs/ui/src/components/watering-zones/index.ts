import { WateringZonesRoot } from "./watering-zones.tsx";
import type { WateringZonesRootProps } from "./watering-zones.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const WateringZones = Object.assign(WateringZonesRoot, {
  Root: WateringZonesRoot,
});

export type WateringZones = {
  Props: WateringZonesRootProps;
  RootProps: WateringZonesRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { WateringZonesRoot } from "./watering-zones.tsx";
export type { WateringZonesLabels, WateringZonesRootProps, WateringZonesRootProps as WateringZonesProps } from "./watering-zones.tsx";
export type { WateringProgress, WateringPump, WateringSettings, WateringStep, WateringZone } from "@rivetjs/cdk/watering";
export type { HomeMapColors } from "../home-plan/home-map.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { wateringZonesVariants } from "../../../styles/src/components/watering-zones/index.ts";

export type { WateringZonesVariants } from "../../../styles/src/components/watering-zones/index.ts";
