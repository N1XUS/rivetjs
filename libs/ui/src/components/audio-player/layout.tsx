import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { AudioPlayerPlayButton, AudioPlayerSpeedButton, AudioPlayerVolumeButton } from "./buttons.tsx";
import { LookContext } from "./context.ts";
import { AudioPlayerTime } from "./time.tsx";
import type { AudioPlayerPartProps, AudioPlayerTextProps } from "./types.ts";
import { AudioPlayerWaveform } from "./waveform.tsx";

const SLOTS = audioPlayerVariants();

/** Title, description and actions above the controls. */
export const AudioPlayerMeta = (props: AudioPlayerPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.meta, local.class)} data-slot="audio-player-meta">
      {local.children}
    </div>
  );
};

/** What the recording is called, on one line. */
export const AudioPlayerTitle = (props: AudioPlayerTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p {...rest} class={composeSlotClassName(SLOTS.title, local.class)} data-slot="audio-player-title">
      {local.children}
    </p>
  );
};

/** A second line under the title, such as who speaks. */
export const AudioPlayerDescription = (props: AudioPlayerTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p
      {...rest}
      class={composeSlotClassName(SLOTS.description, local.class)}
      data-slot="audio-player-description"
    >
      {local.children}
    </p>
  );
};

/** Buttons beside the title, e.g. a download. */
export const AudioPlayerActions = (props: AudioPlayerPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.actions, local.class)} data-slot="audio-player-actions">
      {local.children}
    </div>
  );
};

/** The row of controls. Without children: everything the variant shows. */
export const AudioPlayerControls = (props: AudioPlayerPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { variant } = useContext(LookContext);
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.controls, local.class)}
      data-slot="audio-player-controls"
    >
      {local.children ??
        (variant === "compact"
          ? [<AudioPlayerPlayButton />, <AudioPlayerWaveform />, <AudioPlayerTime />]
          : [
              <AudioPlayerPlayButton />,
              <AudioPlayerWaveform />,
              <AudioPlayerTime />,
              <AudioPlayerSpeedButton />,
              <AudioPlayerVolumeButton />,
            ])}
    </div>
  );
};

/** Props of buttons of yours in the row, which take every attribute of a `div`. */
export interface AudioPlayerExtraProps extends AudioPlayerPartProps {
  /** In a card before the time or before the speed; in a compact player before the bars or at the end. @default "end" */
  placement?: "start" | "end";
}

/** Buttons of yours in the row of controls, e.g. 15 seconds back: the row makes room for them. */
export const AudioPlayerExtra = (props: AudioPlayerExtraProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "placement"]);
  return (
    <div
      data-slot="audio-player-extra"
      {...rest}
      class={composeSlotClassName(SLOTS.extra, local.class)}
      data-placement={local.placement ?? "end"}
    >
      {local.children}
    </div>
  );
};
