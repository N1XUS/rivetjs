import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { Icon } from "@rivetjs/kit/icon";
import { untrack, useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play, Volume2, VolumeX } from "lucide";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotContent } from "../../utils/slot-content.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { LookContext, usePlayer } from "./context.ts";
import type { AudioPlayerSlot } from "./types.ts";

const SLOTS = audioPlayerVariants();

/** Speeds that a press goes through, slowest first. */
const RATES = [1, 1.25, 1.5, 2] as const;

/** Props of our buttons, which take every prop of `Button` but the press. */
export interface AudioPlayerButtonProps extends Omit<ButtonRootProps, "children" | "onPress"> {
  /** Replaces the icon or the text; a function gets the player, for an icon that follows it. Name and press stay. */
  children?: AudioPlayerSlot;
}

/** Plays and pauses. Shows that the sound waits when it takes longer than a moment. */
export const AudioPlayerPlayButton = (props: AudioPlayerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant", "aria-label", "isDisabled"]);
  const player = usePlayer("AudioPlayer.PlayButton");
  const look = useContext(LookContext);
  /** Tells whether the button pauses. */
  const isPlaying = (): boolean => player.status() === "playing";
  /** Tells whether it plays, but nothing is heard yet. */
  const isWaiting = (): boolean => isPlaying() && player.isBuffering();
  return (
    <ButtonRoot
      isIconOnly
      size={look.variant === "card" ? "lg" : "sm"}
      {...rest}
      variant={local.variant ?? (look.color() === "accent" ? "primary" : "secondary")}
      aria-label={local["aria-label"] ?? look.label(isPlaying() ? "pause" : "play")}
      class={composeSlotClassName(SLOTS.playButton, local.class as string | undefined)}
      data-audio-play=""
      data-slot="audio-player-play-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={() => player.toggle()}
    >
      {slotContent(player, local.children, () => (
        <span class={SLOTS.icon()}>
          <span data-shown={isPlaying() ? undefined : "true"}>
            <Icon icon={Play} />
          </span>
          <span data-shown={isPlaying() && !isWaiting() ? "true" : undefined}>
            <Icon icon={Pause} />
          </span>
          <span data-shown={isWaiting() ? "true" : undefined}>
            <SpinnerRoot color="current" size="sm" />
          </span>
        </span>
      ))}
    </ButtonRoot>
  );
};

/** Props of the speed button, which takes every prop of `Button` but the press. */
export interface AudioPlayerSpeedButtonProps extends AudioPlayerButtonProps {
  /** Speeds a press goes through, slowest first. @default [1, 1.25, 1.5, 2] */
  rates?: readonly number[];
}

/** Goes to the next speed. Hidden for recordings under 10 seconds. */
export const AudioPlayerSpeedButton = (props: AudioPlayerSpeedButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "rates", "aria-label", "isDisabled"]);
  const player = usePlayer("AudioPlayer.SpeedButton");
  const look = useContext(LookContext);
  const { locale } = useLocale();
  /** Writes the speed in the language of the page. */
  const text = (): string => cachedIntl(Intl.NumberFormat, locale).format(player.playbackRate());
  /** Goes to the next faster speed, and from the last one to the first. */
  const speedUp = (): void => {
    const rates = local.rates ?? RATES;
    const current = untrack(player.playbackRate);
    player.setPlaybackRate(rates.find((rate) => rate > current) ?? rates[0] ?? 1);
  };
  return (
    <ButtonRoot
      size="sm"
      variant="ghost"
      {...rest}
      aria-label={local["aria-label"] ?? look.label("speed")(player.playbackRate(), text())}
      class={composeSlotClassName(SLOTS.speedButton, local.class as string | undefined)}
      data-slot="audio-player-speed-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={speedUp}
    >
      {slotContent(player, local.children, () => (
        <>{`${text()}×`}</>
      ))}
    </ButtonRoot>
  );
};

/** Turns the sound off and on. The recording goes on meanwhile. */
export const AudioPlayerVolumeButton = (props: AudioPlayerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "aria-label", "isDisabled"]);
  const player = usePlayer("AudioPlayer.VolumeButton");
  const look = useContext(LookContext);
  return (
    <ButtonRoot
      isIconOnly
      size="sm"
      variant="ghost"
      {...rest}
      aria-label={local["aria-label"] ?? look.label(player.isMuted() ? "unmute" : "mute")}
      class={composeSlotClassName(SLOTS.volumeButton, local.class as string | undefined)}
      data-slot="audio-player-volume-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={() => player.setMuted(!untrack(player.isMuted))}
    >
      {slotContent(player, local.children, () => (
        <span class={SLOTS.icon()}>
          <span data-shown={player.isMuted() ? undefined : "true"}>
            <Icon icon={Volume2} />
          </span>
          <span data-shown={player.isMuted() ? "true" : undefined}>
            <Icon icon={VolumeX} />
          </span>
        </span>
      ))}
    </ButtonRoot>
  );
};
