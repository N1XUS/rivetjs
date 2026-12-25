import { LightTileRoot } from "./light-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const LightTile = Object.assign(LightTileRoot, {
  Root: LightTileRoot,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { LightTileRoot } from "./light-tile.tsx";

export type { LightTileLabels, LightTileRootProps } from "./light-tile.tsx";
export type { LightTileRootProps as LightTileProps } from "./light-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { lightTileVariants } from "../../../styles/src/components/light-tile/index.ts";

export type { LightTileVariants } from "../../../styles/src/components/light-tile/index.ts";
