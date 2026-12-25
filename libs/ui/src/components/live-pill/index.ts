import { LivePillAction, LivePillItem, LivePillPart, LivePillRoot, LivePillScene } from "./live-pill.tsx";
import type { LivePillActionProps, LivePillItemProps, LivePillPartProps, LivePillRootProps, LivePillSceneProps } from "./live-pill.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const LivePill = Object.assign(LivePillRoot, {
  Root: LivePillRoot,
  Part: LivePillPart,
  Scene: LivePillScene,
  Item: LivePillItem,
  Action: LivePillAction,
});

export type LivePill = {
  Props: LivePillRootProps;
  RootProps: LivePillRootProps;
  PartProps: LivePillPartProps;
  SceneProps: LivePillSceneProps;
  ItemProps: LivePillItemProps;
  ActionProps: LivePillActionProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { LivePillRoot, LivePillPart, LivePillScene, LivePillItem, LivePillAction } from "./live-pill.tsx";
export type {
  LivePillRootProps,
  LivePillRootProps as LivePillProps,
  LivePillPartProps,
  LivePillSceneProps,
  LivePillItemProps,
  LivePillActionProps,
} from "./live-pill.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";

export type { LivePillVariants } from "../../../styles/src/components/live-pill/index.ts";
