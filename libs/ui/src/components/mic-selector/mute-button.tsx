import { hasMicLevel, isMicMuted, micVoice, toggleMicMuted } from "@rivetjs/cdk/mic-selector";
import type { MicSelectorState } from "@rivetjs/cdk/mic-selector";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Mic, MicOff } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { WaveformRoot } from "../waveform/waveform.tsx";
import { slotsFor, useMic } from "./context.ts";

// Tells the build that `slotsFor` gives only our own classes. Without it tailwind-merge comes along, 9 KB.
// @rivet-class-resolvers slotsFor

/** Props of the mute button, which takes every prop of `Button` but the press. */
export interface MicSelectorMuteButtonProps extends Omit<ButtonRootProps, "onPress" | "children" | "class"> {
  /** Replaces the icon and the small level. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Mutes and unmutes, with a small level beside the icon. */
export const MicSelectorMuteButton = (props: MicSelectorMuteButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const { label, state, variant } = useMic("MicSelector.MuteButton");
  const slots = slotsFor(variant);
  return (
    <ButtonRoot
      variant="tertiary"
      aria-label={() => label(isMicMuted(state) ? "unmute" : "mute")}
      {...rest}
      class={composeSlotClassName(slots.muteButton, local.class)}
      isDisabled={!!(local.isDisabled || state.props.isDisabled)}
      data-muted={() => (isMicMuted(state) ? "true" : undefined)}
      data-slot="mic-selector-mute-button"
      onPress={() => toggleMicMuted(state)}
    >
      {local.children ?? (
        <>
          <span class={slots.muteIcon()} aria-hidden="true">
            <Icon icon={Mic} size={16} data-icon="on" />
            <Icon icon={MicOff} size={16} data-icon="off" />
          </span>
          {hasMicLevel(state) || isMicMuted(state) ? <LevelBars state={state} class={slots.bars()} /> : null}
        </>
      )}
    </ButtonRoot>
  );
};

/** What the small bars need to know. */
interface LevelBarsProps {
  /** State of the selector, whose level they show. */
  state: MicSelectorState;
  /** Class of the slot they stand in. */
  class: string;
}

/** Five small bars beside the microphone icon. Only there while there is something to show. */
const LevelBars = (props: LevelBarsProps): JSX.Element => {
  const state = props.state;
  const voice: VoiceSource = micVoice(state);
  return (
    <WaveformRoot
      aria-hidden="true"
      class={props.class}
      variant="live"
      barCount={5}
      voice={voice}
      state={isMicMuted(state) ? "muted" : "listening"}
    />
  );
};
