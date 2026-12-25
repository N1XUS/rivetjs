import { CameraTileRoot } from "./camera-tile.tsx";
import type { CameraTileRootProps } from "./camera-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CameraTile = Object.assign(CameraTileRoot, {
  Root: CameraTileRoot,
});

export type CameraTile = {
  Props: CameraTileRootProps;
  RootProps: CameraTileRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CameraTileRoot } from "./camera-tile.tsx";
export type { CameraTileLabels, CameraTileRootProps, CameraTileRootProps as CameraTileProps } from "./camera-tile.tsx";
export type { CameraBox, CameraEvent } from "@rivetjs/cdk/camera-tile";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";

export type { CameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
