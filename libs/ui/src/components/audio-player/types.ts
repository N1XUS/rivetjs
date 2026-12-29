import type { AudioPlayer } from "@rivetjs/cdk/audio-player";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { PartProps } from "../../utils/part-props.ts";

/** Props of the parts that are boxes, which take every attribute of a `div`. */
export type AudioPlayerPartProps = PartProps<"div">;

/** Props of title and description, which take every attribute of a `p`. */
export type AudioPlayerTextProps = PartProps<"p">;

/** What the function child of a part gets beside the player. */
interface SlotDrawing {
  /** Draws what we would, to put something beside it. */
  defaultChildren: () => Content;
}

/** Content of yours, or a function of the player. `defaultChildren()` is our drawing. */
export type AudioPlayerSlot<S = unknown> = Content | ((player: AudioPlayer & SlotDrawing & S) => Content);
