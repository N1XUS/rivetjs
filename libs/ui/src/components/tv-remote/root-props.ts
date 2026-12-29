import type { DeviceState } from "@rivetjs/cdk/device";
import type { TvDirection } from "@rivetjs/cdk/tv-remote";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { TvRemoteState } from "./context.ts";
import type { TvRemoteLabels } from "./labels.ts";

/** What an app passes to `TvRemote`: what the television said, and what to do when a key is pressed. */
export interface TvRemoteRootProps
  extends Omit<ElementProps<"div">, "onVolumeChange">, Partial<DeviceState<boolean>> {
  /** Which television: "Living room TV". Only spoken. */
  name: string;
  /** The parts, in your order, with anything of yours between them. @default Controls, Keys, Status: only the remote */
  children?: PartChildren<TvRemoteState>;
  /** It is on, as the television said. `asked` and `isUnanswered` belong to it. @default true */
  value?: boolean;
  /** The button for the power. While a returned promise is open it is pale; if it fails, the television did not answer. */
  onPowerChange?: (isOn: boolean) => unknown;
  /** A swipe or an arrow key. A quick swipe is more than one step. */
  onMove?: (direction: TvDirection, steps: number) => void;
  /** Called by a tap on the pad, and by Enter. */
  onSelect?: () => void;
  /** Called by the key that goes back, and by Escape on the pad. */
  onBack?: () => void;
  /** Called by the key that goes to the first screen. Without it there is no such key. */
  onHome?: () => void;
  /** How far the finger is on its way to the next step, -1 to 1 on both axes. */
  onLean?: (x: number, y: number) => void;
  /** 0 to 1. Without it there is no bar. */
  volume?: number;
  /** Called when the volume should change, also while the finger moves. */
  onVolumeChange?: (volume: number) => void;
  /** Whether the sound is off, as the television said. */
  isMuted?: boolean;
  /** Called when the sound should go off or on. Without it there is no such key. */
  onMutedChange?: (isMuted: boolean) => void;
  /** Whether something plays, as the television said. */
  isPlaying?: boolean;
  /** Called when it should play or pause. Without it there is no such key. */
  onPlayPause?: (isPlaying: boolean) => void;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<TvRemoteLabels>;
  /** Language of the digits of the volume. @default the language of the page */
  locale?: string;
  /** The volume in your words, seen and spoken. @default "32", spoken "32%" */
  formatVolume?: (volume: number) => string;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "asked",
  "children",
  "class",
  "formatVolume",
  "isMuted",
  "isPlaying",
  "isUnanswered",
  "labels",
  "locale",
  "name",
  "onBack",
  "onHome",
  "onLean",
  "onMove",
  "onMutedChange",
  "onPlayPause",
  "onPowerChange",
  "onSelect",
  "onVolumeChange",
  "ref",
  "value",
  "volume",
] as const;
