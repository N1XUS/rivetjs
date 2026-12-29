import type { HomeDevice, HomePlanColors, HomePlanStates, HomeRoom } from "@rivetjs/cdk/home-plan";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { HomePlanState } from "./context.ts";
import type { DeviceWordProps } from "./device-words.ts";
import type { HomePlanLabels } from "./labels.ts";
import type { HomePlanLayer } from "./layer-types.ts";
import type { WhereProps } from "./where.ts";

/** What an app passes to `HomePlan`: the home, what is true in it, and how it looks. */
export interface HomePlanRootProps extends ElementProps<"div">, WhereProps, DeviceWordProps {
  /** What is true, what was asked and what got no answer, by the id of the device. */
  states?: HomePlanStates;
  /** Drawings of your own. Signals that they read draw them again. */
  layers?: readonly HomePlanLayer[];
  /** Two fingers, a trackpad, two taps, + and - bring it closer. @default true for a house, else false */
  isZoomable?: boolean;
  /**
   * Five colors in any form CSS knows; everything else is worked out from them. Also as `--home-plan-card`, `--home-plan-floor` and so on.
   */
  colors?: HomePlanColors;
  /** How much sun comes through the windows, 0 to 1. @default 1 */
  daylight?: number;
  /** Under the name of a room: a temperature. */
  roomText?: (room: HomeRoom) => string | undefined;
  /** Makes the devices of the open room buttons. */
  onDevicePress?: (id: string, device: HomeDevice) => void;
  /** Flat / 3D and the button that turns, when there are no children. @default true */
  hasControls?: boolean;
  /** How a zoom is written. @default "2.6×" */
  formatZoom?: (scale: number) => string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<HomePlanLabels>;
  /**
   * What lies over the picture, from the parts. @default Rooms, Devices, BackButton and Controls; in a house also Floors, Stairs, Title,
   * FloorRail and ZoomControls, with layers also Layers
   */
  children?: PartChildren<HomePlanState>;
}

/** The props the root reads itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "colors",
  "daylight",
  "defaultFloor",
  "defaultRoom",
  "defaultView",
  "defaultWhole",
  "deviceText",
  "floor",
  "floorText",
  "formatPercent",
  "formatZoom",
  "hasControls",
  "isWhole",
  "isZoomable",
  "labels",
  "layers",
  "onDevicePress",
  "onFloorChange",
  "onKeyDown",
  "onRoomChange",
  "onViewChange",
  "onWholeChange",
  "plan",
  "ref",
  "room",
  "roomText",
  "states",
  "style",
  "view",
] as const satisfies readonly (keyof HomePlanRootProps)[];
