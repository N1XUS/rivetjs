import { EnergyFlowRoot } from "./energy-flow.tsx";
import type { EnergyFlowRootProps } from "./energy-flow.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const EnergyFlow = Object.assign(EnergyFlowRoot, {
  Root: EnergyFlowRoot,
});

export type EnergyFlow = {
  Props: EnergyFlowRootProps;
  RootProps: EnergyFlowRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { EnergyFlowRoot } from "./energy-flow.tsx";
export type { EnergyFlowLabels, EnergyFlowRootProps, EnergyFlowRootProps as EnergyFlowProps } from "./energy-flow.tsx";
export type { EnergyFlows, EnergyMoment, EnergyPlace } from "@rivetjs/cdk/energy-flow";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";

export type { EnergyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
