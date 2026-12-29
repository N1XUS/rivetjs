import type { Given } from "../../utils/given.ts";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { BlindControlState, BlindStop } from "./context.ts";
import type { BlindControlLabels } from "./labels.ts";

/** What an app passes to `BlindControl`: where the blind is, and what to do when it should move. */
export interface BlindControlRootProps extends Omit<ElementProps<"div">, "onChange"> {
  /** Name of the blind: "Living room blind". */
  label: string;
  /** How far it is open, 0 to 1. An accessor or a two-way Signal. */
  value?: Given<number>;
  /** How far it is open at first, when it holds that itself. @default 1 */
  defaultValue?: number;
  /** Where it was asked to go and is not yet. */
  asked?: number | (() => number | undefined);
  /** The motor did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** With every step of the finger. */
  onChange?: (value: number) => void;
  /** The finger is up, or a key or a button was pressed. */
  onChangeEnd?: (value: number) => void;
  /** Called when "Try again" was pressed. */
  onRetry?: () => void;
  /** How far the slats are shut: 0 lets the light through, 1 covers the window. An accessor or a two-way Signal. */
  tilt?: Given<number>;
  /** How far the slats are shut at first, when it holds that itself. @default 0.25 */
  defaultTilt?: number;
  /** Called while the slats turn, by hand or by key. */
  onTiltChange?: (tilt: number) => void;
  /** The slats were turned and stop there, on a quarter. */
  onTiltChangeEnd?: (tilt: number) => void;
  /** Address of a picture of what is outside. By default the sky. Anything else, a video or a camera: `BlindControl.View`. */
  view?: string;
  /** How much of the way the motor does in a second. The blind goes to `value` like this. @default 0.62 */
  speed?: number;
  /** The buttons below the window. `[]`: none. @default Open, Half, Closed */
  stops?: readonly BlindStop[];
  /** Language in which numbers are written. @default the nearest I18nProvider */
  locale?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<BlindControlLabels>;
  /** Whether nothing of it can be used. */
  isDisabled?: boolean;
  /** The parts, in your order, with anything of yours between them. @default Scene, Status and Stops */
  children?: PartChildren<BlindControlState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "asked",
  "children",
  "class",
  "defaultTilt",
  "defaultValue",
  "isDisabled",
  "isUnanswered",
  "label",
  "labels",
  "locale",
  "onChange",
  "onChangeEnd",
  "onRetry",
  "onTiltChange",
  "onTiltChangeEnd",
  "ref",
  "speed",
  "stops",
  "tilt",
  "value",
  "view",
] as const;
