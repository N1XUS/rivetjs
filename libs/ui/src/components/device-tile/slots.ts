import { deviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";

/** The classes of all parts, made once for every tile. */
export const SLOTS: ReturnType<typeof deviceTileVariants> = deviceTileVariants();
