import { DoorLockRoot } from "./door-lock.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const DoorLock = Object.assign(DoorLockRoot, {
  Root: DoorLockRoot,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { DoorLockRoot } from "./door-lock.tsx";

export type { DoorLockLabels, DoorLockRootProps } from "./door-lock.tsx";
export type { DoorLockRootProps as DoorLockProps } from "./door-lock.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { doorLockVariants } from "../../../styles/src/components/door-lock/index.ts";

export type { DoorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
