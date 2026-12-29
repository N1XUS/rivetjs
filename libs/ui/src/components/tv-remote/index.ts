import { TvRemoteArrow, TvRemoteControls, TvRemoteKnob, TvRemotePad } from "./controls.tsx";
import type {
  TvRemoteArrowProps,
  TvRemoteControlsProps,
  TvRemoteKnobProps,
  TvRemotePadProps,
} from "./controls.tsx";
import {
  TvRemoteBackKey,
  TvRemoteHomeKey,
  TvRemoteKey,
  TvRemoteKeys,
  TvRemoteMuteKey,
  TvRemotePlayKey,
  TvRemotePowerKey,
} from "./keys.tsx";
import type { TvRemoteKeyProps, TvRemoteKeysProps, TvRemoteReadyKeyProps } from "./keys.tsx";
import { TvRemoteRoot } from "./root.tsx";
import type { TvRemoteRootProps } from "./root-props.ts";
import { TvRemoteScreen } from "./screen.tsx";
import type { TvRemoteScreenProps } from "./screen.tsx";
import { TvRemoteOpened } from "./shelves/opened.tsx";
import type { TvRemoteOpenedProps } from "./shelves/opened.tsx";
import { TvRemoteItem, TvRemoteRows, TvRemoteShelf } from "./shelves/shelf.tsx";
import type { TvRemoteItemProps, TvRemoteRowsProps, TvRemoteShelfProps } from "./shelves/shelf.tsx";
import { TvRemoteShelves } from "./shelves/shelves.tsx";
import type { TvRemoteShelvesProps } from "./shelves/shelves.tsx";
import { TvRemoteStatus } from "./status.tsx";
import type { TvRemoteStatusProps } from "./status.tsx";
import { TvRemoteVolume } from "./volume-bar.tsx";
import type { TvRemoteVolumeProps } from "./volume-bar.tsx";

/** A remote for a television: a pad for swipes, the volume, a few keys and, if you have it, a picture of the screen. */
export const TvRemote = Object.assign(TvRemoteRoot, {
  Root: TvRemoteRoot,
  Screen: TvRemoteScreen,
  Controls: TvRemoteControls,
  Pad: TvRemotePad,
  Knob: TvRemoteKnob,
  Arrow: TvRemoteArrow,
  Volume: TvRemoteVolume,
  Keys: TvRemoteKeys,
  Key: TvRemoteKey,
  PowerKey: TvRemotePowerKey,
  BackKey: TvRemoteBackKey,
  HomeKey: TvRemoteHomeKey,
  PlayKey: TvRemotePlayKey,
  MuteKey: TvRemoteMuteKey,
  Status: TvRemoteStatus,
  Shelves: TvRemoteShelves,
  Rows: TvRemoteRows,
  Shelf: TvRemoteShelf,
  Item: TvRemoteItem,
  Opened: TvRemoteOpened,
});

/** The props of all parts by name, such as `TvRemote["RootProps"]`. */
export type TvRemote = {
  Props: TvRemoteRootProps;
  RootProps: TvRemoteRootProps;
  ScreenProps: TvRemoteScreenProps;
  ControlsProps: TvRemoteControlsProps;
  PadProps: TvRemotePadProps;
  KnobProps: TvRemoteKnobProps;
  ArrowProps: TvRemoteArrowProps;
  VolumeProps: TvRemoteVolumeProps;
  KeysProps: TvRemoteKeysProps;
  KeyProps: TvRemoteKeyProps;
  PowerKeyProps: TvRemoteReadyKeyProps;
  BackKeyProps: TvRemoteReadyKeyProps;
  HomeKeyProps: TvRemoteReadyKeyProps;
  PlayKeyProps: TvRemoteReadyKeyProps;
  MuteKeyProps: TvRemoteReadyKeyProps;
  StatusProps: TvRemoteStatusProps;
  ShelvesProps: TvRemoteShelvesProps;
  RowsProps: TvRemoteRowsProps;
  ShelfProps: TvRemoteShelfProps;
  ItemProps: TvRemoteItemProps;
  OpenedProps: TvRemoteOpenedProps;
};

export type { TvDirection, TvPlace } from "@rivetjs/cdk/tv-remote";
export { tvRemoteVariants } from "../../../styles/src/components/tv-remote/index.ts";
export type { TvRemoteVariants } from "../../../styles/src/components/tv-remote/index.ts";
export { useTvRemote } from "./context.ts";
export type { TvRemoteState } from "./context.ts";
export type { TvRemoteLabels } from "./labels.ts";
export type { TvRemoteRootProps as TvRemoteProps } from "./root-props.ts";
export { useTvRemoteScreen } from "./screen.tsx";
export type { TvRemoteScreenActions } from "./screens.ts";
export type { TvRemoteItemState, TvRemoteShelvesState, TvShelf, TvShelfItem } from "./shelves/context.ts";
export {
  TvRemoteArrow,
  TvRemoteBackKey,
  TvRemoteControls,
  TvRemoteHomeKey,
  TvRemoteItem,
  TvRemoteKey,
  TvRemoteKeys,
  TvRemoteKnob,
  TvRemoteMuteKey,
  TvRemoteOpened,
  TvRemotePad,
  TvRemotePlayKey,
  TvRemotePowerKey,
  TvRemoteRoot,
  TvRemoteRows,
  TvRemoteScreen,
  TvRemoteShelf,
  TvRemoteShelves,
  TvRemoteStatus,
  TvRemoteVolume,
};
export type {
  TvRemoteArrowProps,
  TvRemoteControlsProps,
  TvRemoteItemProps,
  TvRemoteKeyProps,
  TvRemoteKeysProps,
  TvRemoteKnobProps,
  TvRemoteOpenedProps,
  TvRemotePadProps,
  TvRemoteReadyKeyProps,
  TvRemoteRootProps,
  TvRemoteRowsProps,
  TvRemoteScreenProps,
  TvRemoteShelfProps,
  TvRemoteShelvesProps,
  TvRemoteStatusProps,
  TvRemoteVolumeProps,
};
