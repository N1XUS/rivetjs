import { LivePillAction } from "./action.tsx";
import type { LivePillActionProps } from "./action.tsx";
import { LivePillPart } from "./part.tsx";
import type { LivePillPartProps } from "./part.tsx";
import { LivePillRoot } from "./root.tsx";
import type { LivePillRootProps } from "./root.tsx";
import { LivePillItem, LivePillScene } from "./scene.tsx";
import type { LivePillItemProps, LivePillSceneProps } from "./scene.tsx";

/** A small live status that turns from one shape into another. */
export const LivePill = Object.assign(LivePillRoot, {
  Root: LivePillRoot,
  Part: LivePillPart,
  Scene: LivePillScene,
  Item: LivePillItem,
  Action: LivePillAction,
});

/** The props of all parts under one name, for apps that wrap them. */
export type LivePill = {
  /** Those of the pill, for the short way to write it. */
  Props: LivePillRootProps;
  /** Those of the pill, under the name of its part. */
  RootProps: LivePillRootProps;
  /** Those of one shape of the pill. */
  PartProps: LivePillPartProps;
  /** Those of one look of a part. */
  SceneProps: LivePillSceneProps;
  /** Those of something that travels. */
  ItemProps: LivePillItemProps;
  /** Those of a button in a scene. */
  ActionProps: LivePillActionProps;
};

export { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
export type { LivePillVariants } from "../../../styles/src/components/live-pill/index.ts";
export { LivePillAction } from "./action.tsx";
export type { LivePillActionProps } from "./action.tsx";
export { useLivePill } from "./context.ts";
export type { LivePillState } from "./context.ts";
export { LivePillPart } from "./part.tsx";
export type { LivePillPartProps } from "./part.tsx";
export { LivePillRoot } from "./root.tsx";
export type { LivePillRootProps, LivePillRootProps as LivePillProps } from "./root.tsx";
export { LivePillItem, LivePillScene } from "./scene.tsx";
export type { LivePillItemProps, LivePillSceneProps } from "./scene.tsx";
