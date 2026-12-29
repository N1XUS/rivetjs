import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { clamp } from "@rivetjs/cdk/gestures";
import { signal, untrack } from "@rivetjs/reactivity";

import type { TvRemoteRootProps } from "./root-props.ts";

/** How long the volume stays on the screen, in milliseconds. */
const STAYS = 1200;

/** The props that belong to the volume. */
type VolumeProps = Pick<
  TvRemoteRootProps,
  "volume" | "isMuted" | "onVolumeChange" | "onMutedChange" | "formatVolume" | "locale"
>;

/** The volume in numbers and words, and whether it is on the screen. */
export interface TvVolume {
  /** What the bar shows, 0 to 1. A muted television shows 0. */
  level(): number;
  /** Whether nothing is heard: muted, or a volume of 0. */
  isSilent(): boolean;
  /** The volume as a number, such as "32". */
  text(): string;
  /** The volume in percent, for a screen reader. */
  spoken(): string;
  /** Changes the volume, and turns the sound on. */
  change(volume: number): void;
  /** Sets the volume to whole percents, from outside of the bar. */
  set(volume: number): void;
  /** Whether it stands on the screen now. */
  isSeen(): boolean;
  /** Puts it on the screen, which it leaves by itself. */
  show(): void;
  /** Forgets that it has to leave the screen. */
  destroy(): void;
}

/** Reads the volume from the props. `near` is the language around the component. */
export function createVolume(props: VolumeProps, near: string): TvVolume {
  const isSeen = signal(false);
  let leaves: ReturnType<typeof setTimeout> | undefined;
  /** The volume in whole percents, also while the sound is off. */
  const percent = (): number => Math.round((props.volume ?? 0) * 100);
  /** Writes it in the words of the app, or as a number of the language. */
  const write = (value: number, options: Intl.NumberFormatOptions): string => {
    if (props.formatVolume) return props.formatVolume(percent() / 100);
    return cachedIntl(Intl.NumberFormat, props.locale ?? near, options).format(value);
  };
  const volume: TvVolume = {
    level: () => (props.isMuted ? 0 : (props.volume ?? 0)),
    isSilent: () => !!props.isMuted || percent() === 0,
    text: () => write(percent(), {}),
    spoken: () => write(percent() / 100, { style: "percent" }),
    change: (next) =>
      untrack(() => {
        if (props.isMuted) props.onMutedChange?.(false);
        props.onVolumeChange?.(next);
      }),
    set: (next) => volume.change(Math.round(clamp(next, 0, 1) * 100) / 100),
    isSeen,
    show() {
      isSeen.set(true);
      clearTimeout(leaves);
      leaves = setTimeout(() => isSeen.set(false), STAYS);
    },
    destroy: () => clearTimeout(leaves),
  };
  return volume;
}
