import { isMicDisconnected, isMicMuted, micSelection, micStatus } from "@rivetjs/cdk/mic-selector";
import type { MicrophoneStatus } from "@rivetjs/cdk/mic-selector";

import { nameOf } from "./context.ts";
import type { MicSelectorContextValue } from "./context.ts";

/** What to say about the microphone, and what to offer. */
export interface Advice {
  /** Where the microphone stands. `"ready"` with an advice means muted. */
  status: MicrophoneStatus;
  /** What is wrong and what to do about it. */
  text: string;
  /** Label of the button that helps, when one does. */
  action?: string;
  /** Whether the button unmutes. Otherwise it asks the browser. */
  isUnmute?: boolean;
}

/** Picks the advice for the microphone as it is now; `undefined` when it just works. */
export const adviceOf = (context: MicSelectorContextValue): Advice | undefined => {
  const { label, state } = context;
  const status = micStatus(state);
  switch (status) {
    case "ready":
      if (!isMicMuted(state)) return undefined;
      return { status, text: label("muted"), action: label("unmute"), isUnmute: true };
    case "prompt":
      return { status, text: label("prompt"), action: label("allow") };
    case "unavailable":
      if (isMicDisconnected(state))
        return { status, text: label("notConnected")(nameOf(context, micSelection(state))) };
      return { status, text: label("unavailable"), action: label("tryAgain") };
    case "denied":
      return { status, text: label("denied"), action: label("tryAgain") };
    default:
      return { status, text: label(status) };
  }
};
