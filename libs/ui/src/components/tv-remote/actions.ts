import type { TvDirection } from "@rivetjs/cdk/tv-remote";
import { untrack } from "@rivetjs/reactivity";

import type { TvRemoteRootProps } from "./root-props.ts";
import type { Screens } from "./screens.ts";

/** What pad and keys do. A television that is off does nothing. */
export interface RemoteActions {
  /** Moves on by one step or by several. */
  move(direction: TvDirection, steps: number): void;
  /** Chooses what has the focus. */
  select(): void;
  /** Goes back by one screen. */
  back(): void;
  /** Goes to the first screen. */
  home(): void;
  /** Says how far the finger is on its way to the next step. */
  lean(x: number, y: number): void;
  /** Plays, or stops what plays. */
  togglePlay(): void;
}

/** Tells the picture of the screen first and then the app. */
export function createRemoteActions(
  props: TvRemoteRootProps,
  screens: Screens,
  isOn: () => boolean,
): RemoteActions {
  /** Runs what a key does, but only while the television is on. */
  const whenOn = (run: () => void): void =>
    untrack(() => {
      if (isOn()) run();
    });
  const actions: RemoteActions = {
    move: (direction, steps) =>
      whenOn(() => {
        screens.current()?.move?.(direction, steps);
        props.onMove?.(direction, steps);
      }),
    select: () =>
      whenOn(() => {
        // On an open picture OK is play and pause.
        const screen = screens.current();
        if (screen && !screen.select?.()) actions.togglePlay();
        props.onSelect?.();
      }),
    back: () =>
      whenOn(() => {
        screens.current()?.back?.();
        props.onBack?.();
      }),
    home: () =>
      whenOn(() => {
        screens.current()?.home?.();
        props.onHome?.();
      }),
    lean: (x, y) =>
      untrack(() => {
        screens.current()?.lean?.(x, y);
        props.onLean?.(x, y);
      }),
    togglePlay: () => whenOn(() => props.onPlayPause?.(!props.isPlaying)),
  };
  return actions;
}
