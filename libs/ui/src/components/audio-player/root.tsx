import { AudioPlayerContext, createAudioPlayer } from "@rivetjs/cdk/audio-player";
import type { AudioPlayerError } from "@rivetjs/cdk/audio-player";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { audioPlayerVariants } from "../../../styles/src/components/audio-player/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { WaveformSpacing } from "../waveform/waveform-context.ts";
import { LookContext } from "./context.ts";
import { followErrorFocus } from "./error-focus.tsx";
import { AudioPlayerError as ErrorPart } from "./error.tsx";
import type { AudioPlayerLabels } from "./labels.ts";
import { AudioPlayerControls } from "./layout.tsx";
import { createLook } from "./look.tsx";
import { playerOptions } from "./player-options.ts";
import { reportTime } from "./time-change.tsx";
import type { AudioPlayerPartProps } from "./types.ts";

const SLOTS = audioPlayerVariants();

/** Recordings of fewer seconds have no speed button. */
const SHORT = 10;

/** What an app passes to `AudioPlayer`: the recording, how it looks, and who hears about it. */
export interface AudioPlayerRootProps extends Omit<AudioPlayerPartProps, "onError" | "onEnded" | "preload"> {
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
  /** Whether nothing can be played or moved. @default false */
  isDisabled?: boolean;
  /** Muted (controlled): a value, a Signal or an accessor. */
  isMuted?: Given<boolean>;
  /** Whether the sound is off at the start. @default false */
  defaultMuted?: boolean;
  /** Called when the sound goes off or on. */
  onMuteChange?: (isMuted: boolean) => void;
  /** Speed (controlled). The pitch stays the same. */
  playbackRate?: Given<number>;
  /** Speed at the start, when you do not control it. @default 1 */
  defaultPlaybackRate?: number;
  /** Called with the new speed when it changes. */
  onPlaybackRateChange?: (rate: number) => void;
  /** Called when the sound starts or stops. */
  onPlayingChange?: (isPlaying: boolean) => void;
  /** The time shows another whole second, also while somebody drags. For notes or a chapter name beside the player. */
  onTimeChange?: (seconds: number) => void;
  /** Called when the recording has played to its end. */
  onEnded?: () => void;
  /** Called when the file cannot be loaded or played. */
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

const ROOT_PROPS = [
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
  "onTimeChange",
  "onEnded",
  "onError",
  "mediaMetadata",
  "audioRef",
  "labels",
  "aria-label",
  "class",
  "children",
  "ref",
] as const;

/** Plays one recording. The server draws all of it, and nothing runs before the first use. */
export const AudioPlayerRoot = (props: AudioPlayerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ROOT_PROPS);
  const root = createRef<HTMLDivElement>();
  const player = createAudioPlayer(playerOptions(local));
  const look = createLook(local, player);
  const startsMuted = untrack(player.isMuted);

  if (untrack(() => local.onTimeChange)) reportTime(player, (seconds) => local.onTimeChange?.(seconds));
  // Without a length the page needs the file's own: start in view. Otherwise the first use starts the player.
  followErrorFocus(player, root, untrack(() => local.duration) ? "interaction" : "visible");

  let audio: HTMLAudioElement | undefined;
  /** Draws the player, inside the providers. */
  const body = (): JSX.Element => {
    const element = (
      <div
        {...rest}
        ref={(box) => {
          bindRef(box, root as never);
          bindRef(box, local.ref as never);
        }}
        role="group"
        aria-label={local["aria-label"] ?? local.mediaMetadata?.title ?? look.label("player")}
        class={composeSlotClassName(SLOTS.base, local.class, { variant: look.variant })}
        data-audio-player=""
        data-buffering={player.isBuffering() ? "true" : undefined}
        data-color={look.color()}
        data-disabled={player.isDisabled() ? "true" : undefined}
        data-muted={player.isMuted() ? "true" : undefined}
        data-playing={player.status() === "playing" ? "true" : undefined}
        data-short={player.duration() > 0 && player.duration() < SHORT ? "true" : undefined}
        data-slot="audio-player"
        data-status={player.status()}
        data-variant={look.variant}
      >
        <audio
          ref={(sound: HTMLAudioElement) => {
            player.ref(sound);
            audio = sound;
          }}
          crossOrigin={local.crossOrigin}
          muted={startsMuted}
          preload={local.preload ?? "metadata"}
          src={local.src}
        />
        {local.children ?? [<AudioPlayerControls />, <ErrorPart />]}
      </div>
    );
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
