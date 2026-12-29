import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { useClimate } from "./context.ts";

const SLOTS = climateDialVariants();

/** Says for screen readers what it does. Silent at rest: nothing has happened then. */
export const ClimateDialSpoken = (): JSX.Element => {
  const { climate, isTold } = useClimate("ClimateDial");
  return (
    <span role="status" class={SLOTS.live()}>
      {isTold() ? "" : climate.status()}
    </span>
  );
};
