import { EnergyFlowDay, EnergyFlowHours } from "./day.tsx";
import type { EnergyFlowDayProps, EnergyFlowHoursProps } from "./day.tsx";
import { EnergyFlowHead, EnergyFlowNowButton, EnergyFlowText, EnergyFlowTime } from "./head.tsx";
import type { EnergyFlowHeadProps, EnergyFlowNowButtonProps, EnergyFlowPieceProps } from "./head.tsx";
import { EnergyFlowPicture } from "./picture.tsx";
import type { EnergyFlowPictureProps } from "./picture.tsx";
import { EnergyFlowPlace, EnergyFlowPlaceIcon, EnergyFlowPlaceName, EnergyFlowPlaceValue } from "./place.tsx";
import type { EnergyFlowPlacePieceProps, EnergyFlowPlaceProps } from "./place.tsx";
import type { EnergyFlowRootProps } from "./root-props.ts";
import { EnergyFlowRoot } from "./root.tsx";

/** Where the power of a home goes, at any moment of a day. */
export const EnergyFlow = Object.assign(EnergyFlowRoot, {
  Root: EnergyFlowRoot,
  Picture: EnergyFlowPicture,
  Place: EnergyFlowPlace,
  PlaceIcon: EnergyFlowPlaceIcon,
  PlaceValue: EnergyFlowPlaceValue,
  PlaceName: EnergyFlowPlaceName,
  Head: EnergyFlowHead,
  Time: EnergyFlowTime,
  Text: EnergyFlowText,
  NowButton: EnergyFlowNowButton,
  Day: EnergyFlowDay,
  Hours: EnergyFlowHours,
});

/** The props of all parts by name, such as `EnergyFlow["RootProps"]`. */
export type EnergyFlow = {
  Props: EnergyFlowRootProps;
  RootProps: EnergyFlowRootProps;
  PictureProps: EnergyFlowPictureProps;
  PlaceProps: EnergyFlowPlaceProps;
  PlaceIconProps: EnergyFlowPlacePieceProps;
  PlaceValueProps: EnergyFlowPlacePieceProps;
  PlaceNameProps: EnergyFlowPlacePieceProps;
  HeadProps: EnergyFlowHeadProps;
  TimeProps: EnergyFlowPieceProps;
  TextProps: EnergyFlowPieceProps;
  NowButtonProps: EnergyFlowNowButtonProps;
  DayProps: EnergyFlowDayProps;
  HoursProps: EnergyFlowHoursProps;
};

export { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
export type { EnergyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
export type { EnergyFlows, EnergyMoment, EnergyPlace } from "@rivetjs/cdk/energy-flow";
export { useEnergyFlow } from "./context.ts";
export type { EnergyFlowState } from "./context.ts";
export type { EnergyFlowNowState } from "./head.tsx";
export type { EnergyFlowLabels } from "./labels.ts";
export type { EnergyFlowPlaceState } from "./place.tsx";
export type { EnergyFlowRootProps as EnergyFlowProps } from "./root-props.ts";
export {
  EnergyFlowDay,
  EnergyFlowHead,
  EnergyFlowHours,
  EnergyFlowNowButton,
  EnergyFlowPicture,
  EnergyFlowPlace,
  EnergyFlowPlaceIcon,
  EnergyFlowPlaceName,
  EnergyFlowPlaceValue,
  EnergyFlowRoot,
  EnergyFlowText,
  EnergyFlowTime,
};
export type {
  EnergyFlowDayProps,
  EnergyFlowHeadProps,
  EnergyFlowHoursProps,
  EnergyFlowNowButtonProps,
  EnergyFlowPictureProps,
  EnergyFlowPieceProps,
  EnergyFlowPlacePieceProps,
  EnergyFlowPlaceProps,
  EnergyFlowRootProps,
};
