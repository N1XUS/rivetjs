import type { CameraTileController, CameraWords } from "@rivetjs/cdk/camera-tile";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { Cover } from "./cover-state.ts";
import type { LabelOf, Moments } from "./moments.ts";
import type { Talk } from "./talk-state.ts";
import type { CameraTileRootProps, CameraTileState } from "./types.ts";

/** What the server draws. From the first touch on, the controller writes these. */
interface FirstPicture {
  /** Where the needle stands: a share of the track, 1 is now. */
  share: number;
  /** What the corner says, and what the slider tells screen readers. */
  words: CameraWords;
  /** How many steps the slider has from end to end. */
  steps: number;
}

/** What the root shares with its parts, more than an app gets. */
export interface CameraTileContextValue {
  /** The camera as an app sees it, for function children. */
  camera: CameraTileState;
  /** The live props of the root that the picture is drawn from. */
  props: Pick<CameraTileRootProps, "alt" | "name" | "picture" | "preview" | "src">;
  /** Finds a text: the one of the app, or ours. */
  label: LabelOf;
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => CameraTileController | undefined;
  /** What the server draws before any script runs. */
  first: FirstPicture;
  /** The marks of the track, ready to draw. */
  marks: Moments["marks"];
  /** The words under the left end of the track. */
  begins: () => string;
  /** Whether there is something to look back at. */
  canSeek: () => boolean;
  /** Whether asking a lost camera again did not help. */
  isRetryFailed: () => boolean;
  /** The cover, with what it was asked for. */
  cover: Cover;
  /** The words on the lid, which stay while it opens. */
  lidText: () => string;
  /** The button to talk, with what became of it. */
  talk: Talk;
}

export const CameraTileContext = createContext<CameraTileContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTile = (part: string): CameraTileContextValue => {
  const context = useContext(CameraTileContext);
  if (!context) throw new Error(`${part} outside CameraTile`);
  return context;
};

/** The camera and what can be done with it, for a component of yours inside. */
export const useCameraTile = (): CameraTileState => useTile("useCameraTile").camera;
