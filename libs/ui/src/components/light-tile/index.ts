import { LightTileRoot } from "./light-tile.tsx";

/** A lamp or a blind on a tile that is its own dimmer. */
export const LightTile = Object.assign(LightTileRoot, {
  Root: LightTileRoot,
});

export { LightTileRoot } from "./light-tile.tsx";

export type { LightTileLabels, LightTileRootProps } from "./light-tile.tsx";
export type { LightTileRootProps as LightTileProps } from "./light-tile.tsx";

export { lightTileVariants } from "../../../styles/src/components/light-tile/index.ts";

export type { LightTileVariants } from "../../../styles/src/components/light-tile/index.ts";
