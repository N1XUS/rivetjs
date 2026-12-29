import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useTile } from "./context.ts";
import type { DeviceTileState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `DeviceTile.Icon`, the picture in the corner. */
export interface DeviceTileIconProps extends ElementProps<"span"> {
  /** The picture, anything of 24 px. @default the `icon` of the tile */
  children?: PartChildren<DeviceTileState>;
}

/** In the corner. It hops once when the work is done. */
export const DeviceTileIcon = (props: DeviceTileIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { icon, tile } = useTile("DeviceTile.Icon");
  return (
    <span
      aria-hidden="true"
      data-slot="device-tile-icon"
      {...rest}
      class={composeSlotClassName(SLOTS.icon, local.class)}
      data-device-icon=""
    >
      <span class={SLOTS.picture()} data-device-icon-face="">
        {local.children === undefined ? icon() : renderChildren(local.children, tile)}
      </span>
    </span>
  );
};

/** Props of `DeviceTile.Name`, the name on the tile. */
export interface DeviceTileNameProps extends ElementProps<"span"> {
  /** What stands in its place. @default the `name` of the tile. It stays the name for a screen reader. */
  children?: PartChildren<DeviceTileState>;
}

/** The name of the device, as it is seen. */
export const DeviceTileName = (props: DeviceTileNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { name, tile } = useTile("DeviceTile.Name");
  return (
    <span
      data-slot="device-tile-name"
      {...rest}
      class={composeSlotClassName(SLOTS.name, local.class)}
      data-device-name=""
    >
      {local.children === undefined ? name() : renderChildren(local.children, tile)}
    </span>
  );
};

/** Props of `DeviceTile.Status`, the words of the state. */
export interface DeviceTileStatusProps extends ElementProps<"span"> {
  /** What stands in its place. @default the words of the state */
  children?: PartChildren<DeviceTileState>;
}

/** What it does right now. In an open tile it is larger: write sizes in it in `em`. */
export const DeviceTileStatus = (props: DeviceTileStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { tile } = useTile("DeviceTile.Status");
  return (
    <span
      data-slot="device-tile-status"
      {...rest}
      class={composeSlotClassName(SLOTS.status, local.class)}
      data-device-status=""
    >
      {local.children === undefined ? (
        <TextSwapRoot animation="status">{tile.status()}</TextSwapRoot>
      ) : (
        renderChildren(local.children, tile)
      )}
    </span>
  );
};

/** Props of `DeviceTile.Extra`, a piece of your own. */
export interface DeviceTileExtraProps extends ElementProps<"span"> {
  /** The piece itself, anything you draw. */
  children?: PartChildren<DeviceTileState>;
}

/** A piece of yours on the tile: a badge, a second value, a button. Place it with `class`: it goes along when the tile opens. */
export const DeviceTileExtra = (props: DeviceTileExtraProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { tile } = useTile("DeviceTile.Extra");
  return (
    <span
      data-slot="device-tile-extra"
      {...rest}
      class={composeSlotClassName(SLOTS.extra, local.class)}
      data-device-extra=""
    >
      {renderChildren(local.children, tile)}
    </span>
  );
};
