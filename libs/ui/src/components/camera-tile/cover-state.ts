import { computed, untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { LabelOf } from "./moments.ts";
import type { CameraTileRootProps } from "./types.ts";

/** The cover: what the camera said about it, and what it was asked. */
export interface Cover {
  /** Whether the app has a cover at all, which decides about its button. */
  isOffered: () => boolean;
  /** Whether the camera said that it is covered. */
  isCovered: () => boolean;
  /** Whether the lid stands before the picture: it is covered, or was asked to be. */
  isLidDown: () => boolean;
  /** What was asked for and is not confirmed yet. */
  asked: () => boolean | undefined;
  /** Whether an answer is awaited, did not come, or neither. */
  state: () => "asked" | "unanswered" | "ok";
  /** The words that stand on the button now. */
  buttonLabel: () => string;
  /** Asks the camera to cover or uncover itself. */
  setCovered: (isCovered: boolean) => void;
  /** Asks for the opposite of what is wanted now. */
  flip: () => void;
}

/** Creates the cover. Whether it is closed is what the camera said, not what was asked. */
export function createCover(
  props: Pick<CameraTileRootProps, "cover" | "onCoverChange">,
  label: LabelOf,
): Cover {
  const answer = createAnswer<boolean>();
  /** Tells whether the camera said that it is covered. */
  const isCovered = (): boolean => props.cover?.value ?? false;
  /** Finds what was asked for, unless the camera has confirmed it. */
  const asked = (): boolean | undefined => {
    const wanted = props.cover?.asked ?? answer.asked();
    return wanted === isCovered() ? undefined : wanted;
  };
  /** Tells whether an answer is awaited, did not come, or neither. */
  const state = (): ReturnType<Cover["state"]> => {
    if (asked() !== undefined) return "asked";
    return props.cover?.isUnanswered || answer.isUnanswered() ? "unanswered" : "ok";
  };
  /** Asks the app to cover the camera and waits for its answer. */
  const setCovered = (next: boolean): void => untrack(() => answer.wait(next, props.onCoverChange?.(next)));

  const cover: Cover = {
    isOffered: computed(() => props.cover !== undefined),
    isCovered,
    isLidDown: () => isCovered() || asked() === true,
    asked,
    state,
    buttonLabel() {
      const wanted = asked();
      if (wanted !== undefined) return label(wanted ? "covering" : "uncovering");
      if (state() === "unanswered") return label("coverUnanswered");
      return label(isCovered() ? "uncover" : "cover");
    },
    setCovered,
    flip: () => setCovered(!untrack(() => asked() ?? isCovered())),
  };
  return cover;
}
