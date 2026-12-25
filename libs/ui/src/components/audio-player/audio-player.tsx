// AudioPlayer: plays one recording. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Behaviour is `createAudioPlayer` of `@rivetjs/cdk/audio-player`; this file is markup, labels and the state on the root.
// - The server renders the whole player (bars from `peaks`, length from `duration`). Nothing runs before the first use; only
//   a player without `peaks` or `duration` starts when it scrolls into view, because they have to come from the file.
// - The position moves every frame as `--audio-progress` on the waveform; the time text changes once a second.
// - Parts inside (`Transcript`, your own) reach the player through `AudioPlayerContext` of the cdk module.
import { AudioPlayerContext, createAudioPlayer, createScrubber } from "@rivetjs/cdk/audio-player";
import type { AudioPlayer as AudioPlayerController, AudioPlayerError } from "@rivetjs/cdk/audio-player";
import { moveFocus } from "@rivetjs/cdk/gestures";
import { createAudioShape, formatDuration } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, Pause, Play, Volume2, VolumeX } from "lucide";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { barCountOf, readingOf, WaveformContext } from "../waveform/waveform-context.ts";
import type { WaveformSpacing } from "../waveform/waveform-context.ts";
import { WaveformStaticBars, WaveformTrack } from "../waveform/waveform-static.tsx";

const SLOTS = audioPlayerVariants();

/** Shorter recordings have no speed button. */
const SHORT = 10;
const RATES = [1, 1.25, 1.5, 2] as const;

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & { class?: string; children?: Content };

interface AudioPlayerLabels {
  /** Name of a player without a title. */
  player: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  /** Name of the speed button; gets the speed, e.g. 1.25. */
  speed: (rate: number) => string;
  /** Name of the slider. */
  position: string;
  /** What the slider says; gets both times as text ("0:42", "2:18"). */
  positionOf: (time: string, duration: string) => string;
  errorTitle: string;
  errorDescription: string;
  /** Shown when a retry failed too. */
  errorAgain: string;
  retry: string;
}

const LABELS: AudioPlayerLabels = {
  player: "Audio player",
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  unmute: "Unmute",
  speed: (rate) => `${rate}× speed`,
  position: "Playback position",
  positionOf: (time, duration) => `${time} of ${duration}`,
  errorTitle: "Audio unavailable",
  errorDescription: "The file could not be loaded.",
  errorAgain: "The file still could not be loaded. Check your connection.",
  retry: "Retry",
};

interface AudioPlayerLook {
  variant: "card" | "compact";
  color: () => "accent" | "default" | "current";
  peaks: () => readonly number[] | undefined;
  reading: () => "true" | "done" | undefined;
  spacing?: WaveformSpacing;
  words: () => Partial<AudioPlayerLabels> | undefined;
}

const LookContext = createContext<AudioPlayerLook>({
  variant: "card",
  color: () => "accent",
  peaks: () => undefined,
  reading: () => undefined,
  words: () => undefined,
});

const word = <K extends keyof AudioPlayerLabels>(look: AudioPlayerLook, key: K): AudioPlayerLabels[K] => look.words()?.[key] ?? LABELS[key];

/** The player around a part. Parts outside of one stand still. */
const usePlayer = (): AudioPlayerController => useContext(AudioPlayerContext) ?? createAudioPlayer();

/* -------------------------------------------------------------------------------------------------
 * AudioPlayer Root
 * -----------------------------------------------------------------------------------------------*/
interface AudioPlayerRootProps extends Omit<DivProps, "onError" | "onEnded" | "preload"> {
  /** Address of the audio file. */
  src?: string;
  /**
   * Length in seconds. Shown before the file loads, so pass it when you know it: without it the player has to start when it
   * scrolls into view.
   */
  duration?: number;
  /** `"card"`: waveform, time, speed and mute. `"compact"`: a 48 px pill for chats and lists. Read once. @default "card" */
  variant?: "card" | "compact";
  /**
   * Colour of the played part. `"current"` is for a coloured parent (a chat bubble): the whole player takes the text colour
   * around it and loses its own surface.
   *
   * @default "accent"
   */
  color?: "accent" | "default" | "current";
  /**
   * Loudness of the recording in equal parts, 0–1 (`getAudioPeaks` of `@rivetjs/cdk/voice`). Without it the player reads the file
   * when it is on screen, with `preload="none"` after the first play. Files over 20 MB keep even bars.
   */
  peaks?: readonly number[];
  /** Space between the bars. `"tight"`: thin bars close together, and more of them. Read once. @default "default" */
  waveformSpacing?: WaveformSpacing;
  /** What the browser loads before the first play. @default "metadata" */
  preload?: "none" | "metadata" | "auto";
  /** Needed to read the sound of a file from another origin (`followElement`). */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Pauses every other player on the page when this one starts. @default true */
  isExclusive?: boolean;
  /** @default false */
  isDisabled?: boolean;
  /** Muted (controlled). */
  isMuted?: boolean | Signal<boolean> | (() => boolean);
  /** @default false */
  defaultMuted?: boolean;
  onMuteChange?: (isMuted: boolean) => void;
  /** Speed (controlled). The pitch stays the same. */
  playbackRate?: number | Signal<number> | (() => number);
  /** @default 1 */
  defaultPlaybackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onPlayingChange?: (isPlaying: boolean) => void;
  onEnded?: () => void;
  onError?: (error: AudioPlayerError) => void;
  /** Title, artist and artwork for the lock screen and media keys. */
  mediaMetadata?: MediaMetadataInit;
  /** The `<audio>` element: a `ref()` or a function. */
  audioRef?: ((audio: HTMLAudioElement) => void) | null;
  /** Replaces the built-in English texts. */
  labels?: Partial<AudioPlayerLabels>;
  /** Name of the player for assistive technology. @default the title in `mediaMetadata`, else `labels.player` */
  "aria-label"?: string;
}

const AudioPlayerRoot = (props: AudioPlayerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "src",
    "duration",
    "variant",
    "color",
    "peaks",
    "waveformSpacing",
    "preload",
    "crossOrigin",
    "isExclusive",
    "isDisabled",
    "isMuted",
    "defaultMuted",
    "onMuteChange",
    "playbackRate",
    "defaultPlaybackRate",
    "onPlaybackRateChange",
    "onPlayingChange",
    "onEnded",
    "onError",
    "mediaMetadata",
    "audioRef",
    "labels",
    "aria-label",
    "class",
    "children",
  ]);
  const player = createAudioPlayer({
    duration: () => local.duration,
    isExclusive: () => local.isExclusive,
    isDisabled: () => local.isDisabled,
    isMuted: accessorIfLive(local, "isMuted") as boolean | (() => boolean) | undefined,
    defaultMuted: local.defaultMuted,
    onMuteChange: (isMuted) => local.onMuteChange?.(isMuted),
    playbackRate: accessorIfLive(local, "playbackRate") as number | (() => number) | undefined,
    defaultPlaybackRate: local.defaultPlaybackRate,
    onPlaybackRateChange: (rate) => local.onPlaybackRateChange?.(rate),
    onPlayingChange: (isPlaying) => local.onPlayingChange?.(isPlaying),
    onEnded: () => local.onEnded?.(),
    onError: (error) => local.onError?.(error),
    mediaMetadata: () => local.mediaMetadata,
  });
  const variant = local.variant ?? "card";
  const audioShape = createAudioShape({
    // `preload="none"`: nothing is loaded that nobody asked for.
    source: () => (local.peaks || (local.preload === "none" && player.status() === "idle") ? undefined : local.src),
    crossOrigin: () => local.crossOrigin,
  });
  if (!untrack(() => local.peaks)) clientEffect(audioShape.load, { when: untrack(() => local.preload) === "none" ? "interaction" : "visible" });
  const look: AudioPlayerLook = {
    variant,
    color: () => local.color ?? "accent",
    peaks: () => local.peaks ?? audioShape.shape()?.peaks,
    reading: () => readingOf(audioShape, !local.peaks && !!local.src && (local.preload !== "none" || player.status() !== "idle")),
    spacing: local.waveformSpacing,
    words: () => local.labels,
  };
  const root = createRef<HTMLDivElement>();
  const startsMuted = untrack(player.isMuted);

  // The focus follows the control it was on: to "Retry" when the file fails, back to "Play" once it loads.
  let hadError = false;
  let moved = false;
  clientEffect(
    () => {
      const hasError = player.status() === "error";
      const element = root();
      if (!element || hasError === hadError) return;
      hadError = hasError;
      const isInside = element.contains(document.activeElement);
      queueMicrotask(() => {
        if (hasError) {
          moved = isInside;
          if (moved) moveFocus(element.querySelector<HTMLElement>('[data-slot="audio-player-retry-button"]'));
        } else if (moved && (isInside || document.activeElement === document.body)) {
          moved = false;
          moveFocus(element.querySelector<HTMLElement>('[data-slot="audio-player-play-button"]'));
        }
      });
    },
    // Without a length the page needs the file's own: start in view. Otherwise the first use starts the player.
    { when: untrack(() => local.duration) ? "interaction" : "visible" },
  );

  let audio: HTMLAudioElement | undefined;
  const view = () => (
    <div
      {...rest}
      ref={root}
      role="group"
      aria-label={local["aria-label"] ?? local.mediaMetadata?.title ?? word(look, "player")}
      class={composeSlotClassName(SLOTS.base, local.class, { variant })}
      data-audio-player=""
      data-buffering={player.isBuffering() ? "true" : undefined}
      data-color={look.color()}
      data-disabled={player.isDisabled() ? "true" : undefined}
      data-muted={player.isMuted() ? "true" : undefined}
      data-playing={player.status() === "playing" ? "true" : undefined}
      data-short={player.duration() > 0 && player.duration() < SHORT ? "true" : undefined}
      data-slot="audio-player"
      data-status={player.status()}
      data-variant={variant}
    >
      <audio
        ref={(element: HTMLAudioElement) => {
          player.ref(element);
          audio = element;
        }}
        crossOrigin={local.crossOrigin}
        muted={startsMuted}
        preload={local.preload ?? "metadata"}
        src={local.src}
      />
      {local.children ?? [<AudioPlayerControls />, <AudioPlayerErrorPart />]}
    </div>
  );
  const body = () => {
    const element = view();
    // After the attributes: an `audioRef` that sets its own source must not lose it to an absent `src`.
    if (audio) bindRef(audio, local.audioRef as ((element: Element) => void) | null | undefined);
    return element;
  };
  return (
    <Provider token={AudioPlayerContext} value={player}>
      <Provider token={LookContext} value={look}>
        {body()}
      </Provider>
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Layout parts
 * -----------------------------------------------------------------------------------------------*/
/** Title, description and actions above the controls. */
const AudioPlayerMeta = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.meta, local.class)} data-slot="audio-player-meta">
      {local.children}
    </div>
  );
};

type TextProps = Omit<JSX.IntrinsicElements["p"], "class" | "children"> & { class?: string; children?: Content };

const AudioPlayerTitle = (props: TextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p {...rest} class={composeSlotClassName(SLOTS.title, local.class)} data-slot="audio-player-title">
      {local.children}
    </p>
  );
};

const AudioPlayerDescription = (props: TextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p {...rest} class={composeSlotClassName(SLOTS.description, local.class)} data-slot="audio-player-description">
      {local.children}
    </p>
  );
};

/** Buttons beside the title, e.g. a download. */
const AudioPlayerActions = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.actions, local.class)} data-slot="audio-player-actions">
      {local.children}
    </div>
  );
};

/** The row of controls. Without children: everything the variant shows. */
const AudioPlayerControls = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { variant } = useContext(LookContext);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.controls, local.class)} data-slot="audio-player-controls">
      {local.children ??
        (variant === "compact"
          ? [<AudioPlayerPlayButton />, <AudioPlayerWaveform />, <AudioPlayerTime />]
          : [<AudioPlayerPlayButton />, <AudioPlayerWaveform />, <AudioPlayerTime />, <AudioPlayerSpeedButton />, <AudioPlayerVolumeButton />])}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Controls
 * -----------------------------------------------------------------------------------------------*/
type AudioPlayerButtonProps = Omit<ButtonRootProps, "children" | "onPress">;

const AudioPlayerPlayButton = (props: AudioPlayerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "variant", "aria-label", "isDisabled"]);
  const player = usePlayer();
  const look = useContext(LookContext);
  const isPlaying = () => player.status() === "playing";
  const isWaiting = () => isPlaying() && player.isBuffering();
  return (
    <ButtonRoot
      isIconOnly
      size={look.variant === "card" ? "lg" : "sm"}
      {...rest}
      variant={local.variant ?? (look.color() === "accent" ? "primary" : "secondary")}
      aria-label={local["aria-label"] ?? word(look, isPlaying() ? "pause" : "play")}
      class={composeSlotClassName(SLOTS.playButton, local.class as string | undefined)}
      data-slot="audio-player-play-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={() => player.toggle()}
    >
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
    </ButtonRoot>
  );
};

interface AudioPlayerWaveformProps extends Omit<DivProps, "onChange"> {
  /** Number of bars. Bars that do not fit are hidden evenly. Read once. @default 64, 96 when tight */
  barCount?: number;
  /** Space between the bars. Read once. @default `waveformSpacing` of the player */
  spacing?: WaveformSpacing;
  /** @default "lg" in a card, "sm" in a compact player */
  size?: "sm" | "md" | "lg";
}

/** Bars that show and set the position. Children: `Waveform.Bars`, `Waveform.Playhead`. */
const AudioPlayerWaveform = (props: AudioPlayerWaveformProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "barCount", "size", "spacing", "aria-label"]);
  const player = usePlayer();
  const look = useContext(LookContext);
  const spacing = local.spacing ?? look.spacing;
  const barCount = barCountOf(local.barCount, spacing);
  const scrubber = createScrubber({
    position: player.position,
    duration: player.duration,
    isDisabled: player.isDisabled,
    onScrub: player.scrub,
    onCommit: player.seek,
    onCancel: () => player.scrub(undefined),
    onTogglePlay: player.toggle,
    onToggleMute: () => player.setMuted(!untrack(player.isMuted)),
  });
  const body = () => (
    <WaveformTrack
      {...(rest as JSX.IntrinsicElements["div"])}
      scrubber={scrubber}
      time={player.seconds}
      duration={player.duration}
      disabled={player.isDisabled}
      barCount={barCount}
      size={local.size ?? (look.variant === "card" ? "lg" : "sm")}
      spacing={spacing}
      color={look.color()}
      aria-label={local["aria-label"] ?? word(look, "position")}
      valueText={(time, duration) => (duration ? word(look, "positionOf")(formatDuration(time), formatDuration(duration)) : formatDuration(time))}
      hasPlayerKeys
      class={composeSlotClassName(SLOTS.waveform, local.class)}
    >
      {local.children ?? <WaveformStaticBars />}
    </WaveformTrack>
  );
  return (
    <Provider token={WaveformContext} value={{ isLive: false, barCount, spacing, peaks: look.peaks, reading: look.reading }}>
      {body()}
    </Provider>
  );
};

interface AudioPlayerTimeProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /**
   * `"progress"`: "0:42 / 2:18". `"elapsed"`: "0:42". `"remaining"`: what is left, the full length before the first play.
   *
   * @default "progress" in a card, "remaining" in a compact player
   */
  format?: "progress" | "elapsed" | "remaining";
  class?: string;
}

const AudioPlayerTime = (props: AudioPlayerTimeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "format"]);
  const player = usePlayer();
  const { variant } = useContext(LookContext);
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
      {text()}
    </span>
  );
};

interface AudioPlayerSpeedButtonProps extends AudioPlayerButtonProps {
  /** Speeds a press goes through, slowest first. @default [1, 1.25, 1.5, 2] */
  rates?: readonly number[];
}

/** Goes to the next speed. Hidden for recordings under 10 seconds. */
const AudioPlayerSpeedButton = (props: AudioPlayerSpeedButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "rates", "aria-label", "isDisabled"]);
  const player = usePlayer();
  const look = useContext(LookContext);
  const next = () => {
    const rates = local.rates ?? RATES;
    const now = untrack(player.playbackRate);
    player.setPlaybackRate(rates.find((rate) => rate > now) ?? rates[0] ?? 1);
  };
  return (
    <ButtonRoot
      size="sm"
      variant="ghost"
      {...rest}
      aria-label={local["aria-label"] ?? word(look, "speed")(player.playbackRate())}
      class={composeSlotClassName(SLOTS.speedButton, local.class as string | undefined)}
      data-slot="audio-player-speed-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={next}
    >
      {`${player.playbackRate()}×`}
    </ButtonRoot>
  );
};

const AudioPlayerVolumeButton = (props: AudioPlayerButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "aria-label", "isDisabled"]);
  const player = usePlayer();
  const look = useContext(LookContext);
  return (
    <ButtonRoot
      isIconOnly
      size="sm"
      variant="ghost"
      {...rest}
      aria-label={local["aria-label"] ?? word(look, player.isMuted() ? "unmute" : "mute")}
      class={composeSlotClassName(SLOTS.volumeButton, local.class as string | undefined)}
      data-slot="audio-player-volume-button"
      isDisabled={player.isDisabled() || !!local.isDisabled}
      onPress={() => player.setMuted(!untrack(player.isMuted))}
    >
      <span class={SLOTS.icon()}>
        <span data-shown={player.isMuted() ? undefined : "true"}>
          <Icon icon={Volume2} />
        </span>
        <span data-shown={player.isMuted() ? "true" : undefined}>
          <Icon icon={VolumeX} />
        </span>
      </span>
    </ButtonRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * AudioPlayer Error
 * -----------------------------------------------------------------------------------------------*/
interface AudioPlayerErrorProps extends Omit<DivProps, "title"> {
  /** @default `labels.errorTitle` */
  title?: string;
  /** @default `labels.errorDescription`, `labels.errorAgain` when a retry failed */
  description?: string;
  /** @default `labels.retry` */
  retryLabel?: string;
}

/** Takes the place of the controls when the file does not load. */
const AudioPlayerErrorPart = (props: AudioPlayerErrorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "title", "description", "retryLabel"]);
  const player = usePlayer();
  const look = useContext(LookContext);
  // A second failure changes the text, so it is announced again.
  const description = () => local.description ?? word(look, player.failures() > 1 ? "errorAgain" : "errorDescription");
  return (
    <>
      {player.status() === "error" ? (
        <div {...rest} role="alert" class={composeSlotClassName(SLOTS.error, local.class)} data-slot="audio-player-error">
          <span class={SLOTS.errorIcon()}>
            <Icon icon={CircleAlert} />
          </span>
          <div class={SLOTS.errorText()}>
            <p class={SLOTS.errorTitle()}>{local.title ?? word(look, "errorTitle")}</p>
            <p class={SLOTS.errorDescription()}>{description()}</p>
          </div>
          {local.children ?? (
            <ButtonRoot
              size="sm"
              variant="secondary"
              class={SLOTS.retryButton()}
              data-slot="audio-player-retry-button"
              isPending={player.isBuffering()}
              onPress={() => player.retry()}
            >
              {player.isBuffering() ? <SpinnerRoot color="current" size="sm" /> : null}
              {local.retryLabel ?? word(look, "retry")}
            </ButtonRoot>
          )}
        </div>
      ) : null}
    </>
  );
};

export {
  AudioPlayerActions,
  AudioPlayerControls,
  AudioPlayerDescription,
  AudioPlayerErrorPart as AudioPlayerError,
  AudioPlayerMeta,
  AudioPlayerPlayButton,
  AudioPlayerRoot,
  AudioPlayerSpeedButton,
  AudioPlayerTime,
  AudioPlayerTitle,
  AudioPlayerVolumeButton,
  AudioPlayerWaveform,
};
export type {
  AudioPlayerButtonProps,
  AudioPlayerErrorProps,
  AudioPlayerLabels,
  AudioPlayerRootProps,
  AudioPlayerSpeedButtonProps,
  AudioPlayerTimeProps,
  AudioPlayerWaveformProps,
  DivProps as AudioPlayerPartProps,
  TextProps as AudioPlayerTextProps,
};
