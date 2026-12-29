import type { CameraEvent } from "@rivetjs/cdk/camera-tile";
import type { DeviceState } from "@rivetjs/cdk/device";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { CameraTileLabels } from "./labels.ts";

/** The camera and what can be done with it: for a function child of a part, and from `useCameraTile()`. */
export interface CameraTileState {
  /** The moment that is seen, `null` for live. */
  at: () => number | null;
  /** Whether the live picture is seen, and no earlier one. */
  isLive: () => boolean;
  /** The moment or the state in words, as in the corner: "13:52", "Live", "No answer since 14:02". */
  text: () => string;
  /** The event the track stands at, if there is one. */
  event: () => CameraEvent | undefined;
  /** Whether a finger is on the track or the picture. */
  isSeeking: () => boolean;
  /** Goes to a moment. `onSeek` and `onSeekEnd` are called as for a finger. */
  seek: (at: number) => void;
  /** Goes back to the live picture, as the button does. */
  goLive: () => void;
  /** Whether somebody holds the button to talk. */
  isTalking: () => boolean;
  /** Whether the camera said that it is covered. */
  isCovered: () => boolean;
  /** Asks the camera to cover or uncover itself, as the button does. */
  setCovered: (isCovered: boolean) => void;
  /** What the cover was asked for and did not confirm yet. */
  asked: () => boolean | undefined;
  /** Whether the camera does not answer at the moment. */
  isUnanswered: () => boolean;
  /** Whether the camera is being asked again right now. */
  isRetrying: () => boolean;
  /** Asks a camera that does not answer again. */
  retry: () => void;
}

/** The state for a part that has a drawing of ours. */
export interface CameraTilePartState extends CameraTileState {
  /** Draws what we would show there, to put something beside it. */
  defaultChildren: () => Content;
}

/** The state for the button to talk and the button that covers. */
export interface CameraTileButtonState extends CameraTilePartState {
  /** The words that stand on the button now. */
  label: () => string;
}

/** What an app passes to `CameraTile` to show a camera and hear what people do. */
export interface CameraTileRootProps extends ElementProps<"div"> {
  /** Which camera it is, such as "Garden". */
  name: string;
  /** This moment, in milliseconds since 1970: the right end of the track. */
  now: number;
  /** The parts of the tile. @default View, Track and Actions */
  children?: PartChildren<CameraTileState>;
  /**
   * A video, a canvas, an image: `(camera) => <img src={pictureAt(camera.at())} />`. A function, so that the picture of the first
   * page stays the same element when the tile wakes up.
   */
  picture?: (camera: CameraTileState) => Content;
  /** Address of an image, instead of `picture`. */
  src?: string;
  /** What the image of `src` shows. @default the name */
  alt?: string;
  /** A tiny version of the live picture. It stands there, soft, until the live one has come. */
  preview?: string;
  /** How far the track goes back, in milliseconds. @default 24 hours */
  span?: number;
  /** What happened. The track stops there, and the picture leans in to `box`. */
  events?: readonly CameraEvent[];
  /** How much moved, 0 to 1, from the start of the track to its end, in even steps. @default a hill at every event */
  motion?: readonly number[];
  /** The moment shown, `null` for live. Leave it out and the tile keeps it itself. */
  at?: number | null;
  /**
   * The moment under the finger, `null` when it is live again. Also on the way: a small picture for it fits into
   * `CameraTile.Thumbnail`.
   */
  onSeek?: (at: number | null) => void;
  /** It came to rest there: load the real picture. While a returned promise is open, the picture is soft. */
  onSeekEnd?: (at: number | null) => unknown;
  /** Keeps the picture soft while it is on its way. */
  isLoading?: boolean;
  /** The cover: `value` is what the camera said. Without it there is no button for it. */
  cover?: DeviceState<boolean>;
  /** Since when it is covered, in milliseconds since 1970. */
  coveredAt?: number;
  /**
   * The button to cover was pressed. While a returned promise is open the lid is pale; if it fails, the camera did not answer.
   */
  onCoverChange?: (isCovered: boolean) => unknown;
  /** The button to talk is held. Return a promise while the way to the camera is made. Without it there is no button. */
  onTalkStart?: () => unknown;
  /** The button to talk was let go: close the microphone. */
  onTalkEnd?: () => void;
  /** Loudness of the voice, 0 to 1, read while somebody talks. */
  talkLevel?: () => number;
  /** The camera does not answer. The last picture stays, pale. */
  isUnanswered?: boolean;
  /** When it answered last, in milliseconds since 1970. */
  answeredAt?: number;
  /** Ask the camera again. While a returned promise is open the button waits. */
  onRetry?: () => unknown;
  /** Where the camera is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Language that the times are written in. @default the nearest I18nProvider */
  locale?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<CameraTileLabels>;
}
