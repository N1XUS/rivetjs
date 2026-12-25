import { RelativeTimeRoot } from "./relative-time.tsx";
import type { RelativeTimeRootProps } from "./relative-time.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RelativeTime = Object.assign(RelativeTimeRoot, {
  Root: RelativeTimeRoot,
});

export type RelativeTime = {
  Props: RelativeTimeRootProps;
  RootProps: RelativeTimeRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { RelativeTimeRoot } from "./relative-time.tsx";
export type { RelativeTimeRootProps, RelativeTimeRootProps as RelativeTimeProps } from "./relative-time.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { relativeTimeVariants } from "../../../styles/src/components/relative-time/index.ts";

export type { RelativeTimeVariants } from "../../../styles/src/components/relative-time/index.ts";
