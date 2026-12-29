import type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";
import { untrack } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { MorphButtonRootProps } from "./root.tsx";

/** Whose icon stands in a place: one of the app, none, or ours when nothing is said. */
type IconChoice = "own" | "none" | undefined;

/** What the button is made of. Decided once from the first props, because the markup cannot change under a motion. */
export interface ButtonLook {
  /** The status it begins with. */
  first: MorphButtonStatus;
  /** Whether it closes over a bar; otherwise its word changes and a loader turns. */
  isBar: boolean;
  /** Whether a picture goes along. */
  hasPhoto: boolean;
  /** How much was done at the beginning, `0` to `100`. */
  firstProgress: number | undefined;
  /** Whose icon stands before the word after a failure. */
  retry: IconChoice;
  /** Whose icon is the answer. */
  done: IconChoice;
}

/** Reads the look out of the first props, without following them. */
export function readLook(
  props: Pick<MorphButtonRootProps, "doneIcon" | "progress" | "retryIcon" | "thumbnail">,
  first: MorphButtonStatus,
): ButtonLook {
  return untrack(() => {
    const hasPhoto = props.thumbnail !== undefined;
    return {
      first,
      isBar: hasPhoto || props.progress !== undefined,
      hasPhoto,
      firstProgress: props.progress,
      retry: choiceOf(props.retryIcon),
      done: choiceOf(props.doneIcon),
    };
  });
}

/** Tells an icon that was given from one that was switched off. */
function choiceOf(icon: Content | null | undefined): IconChoice {
  if (icon === undefined) return undefined;
  return icon === null ? "none" : "own";
}
