import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { DeviceTileState } from "./context.ts";
import type { DeviceTileLabels } from "./labels.ts";

/** What an app passes to `DeviceTile`: what the device said, and what to do when it is pressed. */
export interface DeviceTileRootProps extends Omit<ElementProps<"div">, "onChange"> {
  /** Name of the device, seen and spoken. */
  name: string;
  /** Anything of 24 px: `<Icon icon={Coffee} />`. */
  icon?: Content;
  /** It is on. Only what the device itself said. */
  value: boolean;
  /** What it was asked to be, until it answers: pale. */
  asked?: boolean;
  /** It was asked and did not answer: red. */
  isUnanswered?: boolean;
  /** The switch was pressed. While a returned promise is open the tile is pale; if it fails, the device did not answer. */
  onChange?: (value: boolean) => unknown;
  /** What it does right now, in words: "82 W", "35 min left". @default "On" or "Off" */
  status?: string;
  /** Under the status when open: "0.42 kWh today". */
  detail?: string;
  /** How far its work is, 0 to 1. The fill shows it instead of on and off. */
  progress?: number;
  /** The work is done: say in `status` what to do now. */
  isFinished?: boolean;
  /** It will switch by itself: a ring around the switch. */
  isTimed?: boolean;
  /** Whether its details are seen. Leave it out and the tile keeps it. */
  isOpen?: boolean;
  /** Whether it is open at first, when the tile keeps it. */
  defaultOpen?: boolean;
  /** Called when the tile was opened or closed. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Whether nothing of it can be used. */
  isDisabled?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<DeviceTileLabels>;
  /**
   * What there is to see when it is open: `DeviceTile.History`, `DeviceTile.Timer`, or your own. Without it, or without a group, it does
   * not open. A function draws the tile itself, from its parts and pieces of yours. It opens by `DeviceTile.OpenButton` then.
   */
  children?: PartChildren<DeviceTileState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "asked",
  "children",
  "class",
  "defaultOpen",
  "detail",
  "icon",
  "isDisabled",
  "isFinished",
  "isOpen",
  "isTimed",
  "isUnanswered",
  "labels",
  "name",
  "onChange",
  "onKeyDown",
  "onOpenChange",
  "progress",
  "ref",
  "status",
  "value",
] as const;
