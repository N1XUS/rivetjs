import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import type { DeviceTileState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `DeviceTile.Panel`, the open part of a tile. */
export interface DeviceTilePanelProps extends ElementProps<"div"> {
  /** What stands in the panel. @default Detail and the children of the tile */
  children?: PartChildren<DeviceTileState>;
}

/** What there is to see while the tile is open. */
export const DeviceTilePanel = (props: DeviceTilePanelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { details, tile } = useTile("DeviceTile.Panel");
  return (
    <div
      data-slot="device-tile-panel"
      {...rest}
      class={composeSlotClassName(SLOTS.panel, local.class)}
      data-device-panel=""
    >
      {local.children === undefined ? (
        <>
          <DeviceTileDetail />
          {details()}
        </>
      ) : (
        renderChildren(local.children, tile)
      )}
    </div>
  );
};

/** Props of `DeviceTile.Detail`, one line of the open part. */
export interface DeviceTileDetailProps extends ElementProps<"span"> {
  /** What stands in the line. @default the `detail` of the tile */
  children?: PartChildren<DeviceTileState>;
}

/** The line under the large status. */
export const DeviceTileDetail = (props: DeviceTileDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { detail, tile } = useTile("DeviceTile.Detail");
  return (
    <span data-slot="device-tile-detail" {...rest} class={composeSlotClassName(SLOTS.detail, local.class)}>
      {local.children === undefined ? detail() : renderChildren(local.children, tile)}
    </span>
  );
};
