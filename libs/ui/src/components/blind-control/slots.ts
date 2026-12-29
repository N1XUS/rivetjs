import { blindControlVariants } from "../../../styles/src/components/blind-control/index.ts";

/** The classes of all parts, made once for every blind. */
export const SLOTS: ReturnType<typeof blindControlVariants> = blindControlVariants();
