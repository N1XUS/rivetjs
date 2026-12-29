import { formatDuration } from "@rivetjs/cdk/voice";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { slotContent } from "../../utils/slot-content.ts";
import { LookContext, usePlayer } from "./context.ts";
import type { AudioPlayerSlot } from "./types.ts";

const SLOTS = audioPlayerVariants();

/** What the function child gets beside the player. */
interface TimeText {
  /** Writes the time in the format of the part. */
  text: () => string;
}

/** Props of the time, which takes every attribute of a `span`. */
export interface AudioPlayerTimeProps extends ElementProps<"span"> {
  /**
   * `"progress"`: "0:42 / 2:18". `"elapsed"`: "0:42". `"remaining"`: what is left, the full length before the first play.
   *
   * @default "progress" in a card, "remaining" in a compact player
   */
  format?: "progress" | "elapsed" | "remaining";
  /** A function gets the player and `text()`, the time in `format`. */
  children?: AudioPlayerSlot<TimeText>;
}

/** The time as text, which changes once a second. */
export const AudioPlayerTime = (props: AudioPlayerTimeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format"]);
  const player = usePlayer("AudioPlayer.Time");
  const { variant } = useContext(LookContext);
  /** Writes the time in the format that is asked for. */
  const text = (): string => {
    const format = local.format ?? (variant === "card" ? "progress" : "remaining");
    const time = formatDuration(player.seconds());
    const duration = player.duration();
    if (format === "elapsed" || !duration) return time;
    // Whole seconds on both sides, so the two numbers add up to the length.
    if (format === "remaining") return formatDuration(Math.floor(duration) - player.seconds());
    return `${time} / ${formatDuration(duration)}`;
  };
  return (
    <span {...rest} class={composeSlotClassName(SLOTS.time, local.class)} data-slot="audio-player-time">
      {local.children === undefined
        ? text()
        : slotContent({ ...player, text } as typeof player, local.children, () => <>{text()}</>)}
    </span>
  );
};
