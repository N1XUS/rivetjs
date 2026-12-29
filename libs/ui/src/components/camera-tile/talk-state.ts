import type { CameraTalk } from "@rivetjs/cdk/camera-tile";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { LabelOf } from "./moments.ts";
import type { CameraTileRootProps } from "./types.ts";

/** How far the way to the camera is made: asked for, open, or not found. */
type TalkState = "asked" | "talking" | "failed";

/** The button to talk: whether it is held, and what it says. */
export interface Talk {
  /** Whether the app can talk at all, which decides about the button. */
  isOffered: () => boolean;
  /** Whether there is a voice to draw into the bars. */
  hasLevel: boolean;
  /** Whether somebody holds the button right now. */
  isTalking: () => boolean;
  /** How far the way to the camera is made, nothing while nobody talks. */
  state: () => TalkState | undefined;
  /** The words that stand on the button now. */
  buttonLabel: () => string;
  /** Takes what the button did, and calls the app for it. */
  onTalk: (what: CameraTalk) => void;
}

const LABEL_OF = { asked: "connecting", talking: "talking", failed: "talkFailed" } as const;

/** Creates the state of the button to talk. */
export function createTalk(
  props: Pick<CameraTileRootProps, "onTalkEnd" | "onTalkStart" | "talkLevel">,
  label: LabelOf,
): Talk {
  const line = createAnswer<true>();
  const isTalking = signal(false);
  const wasTooShort = signal(false);
  /** Tells how far the way to the camera is made. */
  const state = (): TalkState | undefined => {
    if (isTalking()) return line.asked() ? "asked" : "talking";
    return line.isUnanswered() ? "failed" : undefined;
  };

  const talk: Talk = {
    isOffered: computed(() => props.onTalkStart !== undefined),
    hasLevel: untrack(() => props.talkLevel !== undefined),
    isTalking,
    state,
    buttonLabel() {
      const now = state();
      if (now) return label(LABEL_OF[now]);
      return label(wasTooShort() ? "keepHolding" : "talk");
    },
    onTalk: (what) =>
      untrack(() => {
        wasTooShort.set(what === "short");
        if (what === "short") return;
        isTalking.set(what === "start");
        if (what === "start") return line.wait(true, props.onTalkStart?.());
        if (line.asked()) line.clear();
        props.onTalkEnd?.();
      }),
  };
  return talk;
}
