import type { TvDirection } from "@rivetjs/cdk/tv-remote";

/** What a picture of the screen does when somebody uses the remote. Leave out what it does not do. */
export interface TvRemoteScreenActions {
  /** A swipe or an arrow key. A quick swipe is more than one step. */
  move?: (direction: TvDirection, steps: number) => void;
  /** OK. `true` when it was used up: a picture was opened. Otherwise OK is play and pause. */
  select?: () => boolean | void;
  /** Called by the key that goes back, and by Escape on the pad. */
  back?: () => void;
  /** Called by the key that goes to the first screen. */
  home?: () => void;
  /** How far the finger is on its way to the next step, -1 to 1 on both axes. */
  lean?: (x: number, y: number) => void;
}

/** The pictures of the screen that follow one remote. */
export interface Screens {
  /** The one that listens: the last that came. */
  current(): TvRemoteScreenActions | undefined;
  /** Adds one, and gives back what takes it away again. */
  add(screen: TvRemoteScreenActions): () => void;
}

/** Holds the pictures that follow a remote. */
export function createScreens(): Screens {
  const all: TvRemoteScreenActions[] = [];
  const screens: Screens = {
    current: () => all.at(-1),
    add(screen) {
      all.push(screen);
      return () => {
        const at = all.indexOf(screen);
        if (at >= 0) all.splice(at, 1);
      };
    },
  };
  return screens;
}
