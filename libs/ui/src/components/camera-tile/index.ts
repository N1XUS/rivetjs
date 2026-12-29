import { CameraTileActions, CameraTileCoverButton, CameraTileTalkButton } from "./actions.tsx";
import type {
  CameraTileActionsProps,
  CameraTileCoverButtonProps,
  CameraTileTalkButtonProps,
} from "./actions.tsx";
import { CameraTileLid } from "./lid.tsx";
import type { CameraTileLidProps } from "./lid.tsx";
import {
  CameraTileCaption,
  CameraTileLiveButton,
  CameraTileOverlay,
  CameraTileRetryButton,
  CameraTileShade,
  CameraTileTag,
} from "./overlay.tsx";
import type {
  CameraTileCaptionProps,
  CameraTileLiveButtonProps,
  CameraTileOverlayProps,
  CameraTileRetryButtonProps,
  CameraTileTagProps,
} from "./overlay.tsx";
import { CameraTileRoot } from "./root.tsx";
import { CameraTileThumbnail, CameraTileTrack } from "./track.tsx";
import type { CameraTileThumbnailProps, CameraTileTrackProps } from "./track.tsx";
import type { CameraTileRootProps } from "./types.ts";
import { CameraTilePicture, CameraTileView } from "./view.tsx";
import type { CameraTilePictureProps, CameraTileViewProps } from "./view.tsx";

/** A camera with its last day on a track, a cover and a button to talk. */
export const CameraTile = Object.assign(CameraTileRoot, {
  Root: CameraTileRoot,
  View: CameraTileView,
  Picture: CameraTilePicture,
  Overlay: CameraTileOverlay,
  Shade: CameraTileShade,
  Tag: CameraTileTag,
  Caption: CameraTileCaption,
  LiveButton: CameraTileLiveButton,
  RetryButton: CameraTileRetryButton,
  Lid: CameraTileLid,
  Track: CameraTileTrack,
  Thumbnail: CameraTileThumbnail,
  Actions: CameraTileActions,
  TalkButton: CameraTileTalkButton,
  CoverButton: CameraTileCoverButton,
});

/** The props of all parts by name, such as `CameraTile["RootProps"]`. */
export type CameraTile = {
  Props: CameraTileRootProps;
  RootProps: CameraTileRootProps;
  ViewProps: CameraTileViewProps;
  PictureProps: CameraTilePictureProps;
  OverlayProps: CameraTileOverlayProps;
  TagProps: CameraTileTagProps;
  CaptionProps: CameraTileCaptionProps;
  LiveButtonProps: CameraTileLiveButtonProps;
  RetryButtonProps: CameraTileRetryButtonProps;
  LidProps: CameraTileLidProps;
  TrackProps: CameraTileTrackProps;
  ThumbnailProps: CameraTileThumbnailProps;
  ActionsProps: CameraTileActionsProps;
  TalkButtonProps: CameraTileTalkButtonProps;
  CoverButtonProps: CameraTileCoverButtonProps;
};

export type { CameraBox, CameraEvent } from "@rivetjs/cdk/camera-tile";
export { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
export type { CameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
export * from "./actions.tsx";
export { useCameraTile } from "./context.ts";
export type { CameraTileLabels } from "./labels.ts";
export * from "./lid.tsx";
export * from "./overlay.tsx";
export * from "./root.tsx";
export * from "./track.tsx";
export type {
  CameraTileButtonState,
  CameraTilePartState,
  CameraTileRootProps,
  CameraTileRootProps as CameraTileProps,
  CameraTileState,
} from "./types.ts";
export * from "./view.tsx";
