import type { TvDirection, TvPadController, TvVolumeController } from "@rivetjs/cdk/tv-remote";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { Words } from "./labels.ts";
import type { Screens } from "./screens.ts";

/** The remote now, and what its keys do. While the television is off only `togglePower` does something. */
export interface TvRemoteState {
  /** Whether the television is on, as it said. */
  isOn: () => boolean;
  /** 0 to 1, `undefined` without a volume. */
  volume: () => number | undefined;
  /** The volume as it is written on the bar: "32", "Muted". */
  volumeText: () => string;
  /** Whether the sound was turned off. */
  isMuted: () => boolean;
  /** Whether something plays right now. */
  isPlaying: () => boolean;
  /** What the power was asked for and is not true yet. */
  asked: () => boolean | undefined;
  /** Whether the television did not answer the last time. */
  isUnanswered: () => boolean;
  /** Moves on, as an arrow key does. @default 1 step */
  move: (direction: TvDirection, steps?: number) => void;
  /** Chooses, as a tap on the pad does. */
  select: () => void;
  /** Goes back, as the key does. */
  back: () => void;
  /** Goes to the first screen, as the key does. */
  home: () => void;
  /** Plays, or stops what plays. */
  togglePlay: () => void;
  /** Turns the sound off, or on again. */
  toggleMute: () => void;
  /** Sets the volume, 0 to 1, and turns the sound on. */
  setVolume: (volume: number) => void;
  /** Asks the television to switch on or off. */
  togglePower: () => void;
}

/** The state of a part with what we would draw, for a function as its children. */
export type Drawn<State> = State & {
  /** What we draw there, to put something beside it. */
  defaultChildren: () => Content;
};

/** What the root shares with its parts, more than an app gets. */
export interface TvRemoteContextValue {
  /** The remote and what its keys do, open to apps. */
  remote: TvRemoteState;
  /** The pictures of the screen that follow this remote. */
  screens: Screens;
  /** Words of the app, or ours. */
  words: Words;
  /** The volume as a screen reader hears it. */
  spokenVolume: () => string;
  /** Whether nothing is heard: muted, or a volume of 0. */
  isSilent: () => boolean;
  /** Whether the volume stands on the screen now. */
  isVolumeSeen: () => boolean;
  /** The level the page was sent with, or the one of now for a bar that comes later. */
  levelNow: () => number;
  /** The keys that have something to do, because the app listens. */
  has: Record<"power" | "home" | "play" | "mute", () => boolean>;
  /** What is said about the power: that it was asked, or got no answer. */
  statusText: () => string;
  /** Tells the root which element is the pad. */
  padRef: unknown;
  /** Tells the root which element is the bar for the volume. */
  barRef: unknown;
  /** The behaviour of the pad, attached when somebody touches it first. */
  attachPad: () => TvPadController | undefined;
  /** The behaviour of the bar, attached when somebody touches it first. */
  attachVolume: () => TvVolumeController | undefined;
  /** Whether the app wrote the parts: then the root speaks to screen readers, not the status. */
  hasOwnLayout: () => boolean;
}

export const TvRemoteContext = createContext<TvRemoteContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useRemote = (part: string): TvRemoteContextValue => {
  const context = useContext(TvRemoteContext);
  if (!context) throw new Error(`${part} outside TvRemote`);
  return context;
};

/** The remote and what its keys do, for a component of yours inside. */
export const useTvRemote = (): TvRemoteState => useRemote("useTvRemote").remote;
