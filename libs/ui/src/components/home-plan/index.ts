import { HomePlanRoot } from "./home-plan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const HomePlan = Object.assign(HomePlanRoot, { Root: HomePlanRoot });

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { HomePlanRoot } from "./home-plan.tsx";

export type { HomePlanLabels, HomePlanRootProps, HomePlanView } from "./home-plan.tsx";
export type { HomePlanRootProps as HomePlanProps } from "./home-plan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { homePlanVariants } from "../../../styles/src/components/home-plan/index.ts";

export type { HomePlanVariants } from "../../../styles/src/components/home-plan/index.ts";
