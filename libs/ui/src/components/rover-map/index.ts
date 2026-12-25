import { RoverMapRoot } from "./rover-map.tsx";
import type { RoverMapRootProps } from "./rover-map.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RoverMap = Object.assign(RoverMapRoot, {
  Root: RoverMapRoot,
});

export type RoverMap = {
  Props: RoverMapRootProps;
  RootProps: RoverMapRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { RoverMapRoot } from "./rover-map.tsx";
export type { RoverMapLabels, RoverMapRootProps, RoverMapRootProps as RoverMapProps, RoverRobot } from "./rover-map.tsx";
export type { RoverPoint } from "@rivetjs/cdk/rover-map";
export type { HomeMapColors } from "../home-plan/home-map.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";

export type { RoverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
