import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { GroupContext } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `DeviceTile.Group`, the grid of tiles. */
export interface DeviceTileGroupProps extends PartProps<"div"> {
  /** `DeviceTile`s, as direct children. An open one lies over the others. */
  children?: Content;
}

/** The grid of tiles. Only a tile in a group can open: it needs a place to lie over. */
export const DeviceTileGroup = (props: DeviceTileGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <Provider token={GroupContext} value={true}>
      <div
        role="group"
        data-slot="device-tile-group"
        {...rest}
        class={composeSlotClassName(SLOTS.group, local.class)}
        data-device-group=""
      >
        {local.children}
      </div>
    </Provider>
  );
};
