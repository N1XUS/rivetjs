import type { RadialDialRootProps } from "./root-props.ts";
import { RadialDialRoot } from "./root.tsx";
import { RadialDialBelow, RadialDialUnit, RadialDialValue } from "./value.tsx";
import type { RadialDialBelowProps, RadialDialUnitProps, RadialDialValueProps } from "./value.tsx";

/** A round dial that turns like a knob, with its number in the middle. */
export const RadialDial = Object.assign(RadialDialRoot, {
  Root: RadialDialRoot,
  Value: RadialDialValue,
  Below: RadialDialBelow,
  Unit: RadialDialUnit,
});

/** The props of all parts by name, such as `RadialDial["RootProps"]`. */
export type RadialDial = {
  Props: RadialDialRootProps;
  RootProps: RadialDialRootProps;
  ValueProps: RadialDialValueProps;
  BelowProps: RadialDialBelowProps;
  UnitProps: RadialDialUnitProps;
};

export { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
export type { RadialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
export { useRadialDial } from "./context.ts";
export type { RadialDialState, RadialDialValueState } from "./context.ts";
export type { RadialDialRootProps as RadialDialProps } from "./root-props.ts";
export { RadialDialBelow, RadialDialRoot, RadialDialUnit, RadialDialValue };
export type { RadialDialBelowProps, RadialDialRootProps, RadialDialUnitProps, RadialDialValueProps };
