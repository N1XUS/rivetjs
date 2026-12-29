import type { SwipeReplyController } from "@rivetjs/cdk/swipe-reply";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { SwipeReplyLabels } from "./labels.ts";
import type { SwipeReplyReaction } from "./reactions.ts";

/** What `useSwipeReply()` gives, and what the `render…` functions get. */
export interface SwipeReplyState {
  /** Whether the bar of reactions is out. */
  isOpen: () => boolean;
  /** Id of the reaction on the message, `null` without one. */
  reaction: () => string | null;
  /** Answers the message, the same as a pull. */
  reply: () => void;
  /** Opens the bar with the focus on it. */
  open: () => void;
  /** Closes the bar without picking a reaction. */
  close: () => void;
  /** Puts a reaction on the message without the flight. `null`, or the one that is there: takes it off. */
  pick: (id: string | null) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface SwipeReplyContextValue {
  /** The message as an app sees it, for its own components. */
  state: SwipeReplyState;
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => SwipeReplyController | undefined;
  /** Id of the message, which describes the buttons. */
  id: string;
  /** The reactions that the bar offers. */
  reactions: () => readonly SwipeReplyReaction[];
  /** Finds a reaction by its id, nothing for one that is not offered. */
  find: (id: string | null) => SwipeReplyReaction | undefined;
  /** Finds a text: the one of the app, or ours. */
  label: <K extends keyof SwipeReplyLabels>(key: K) => SwipeReplyLabels[K];
  /** Whether the app takes answers, which decides about the button. */
  canReply: () => boolean;
  /** Whether people are kept from using the message. */
  isDisabled: () => boolean | undefined;
  /** Whether it is your own message, on the far side. */
  isOwn: () => boolean | undefined;
}

export const SwipeReplyContext = createContext<SwipeReplyContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useMessage = (part: string): SwipeReplyContextValue => {
  const message = useContext(SwipeReplyContext);
  if (!message) throw new Error(`${part} outside SwipeReply`);
  return message;
};

/** The message around: its reaction, the bar, and the way to use both. */
export const useSwipeReply = (): SwipeReplyState => useMessage("useSwipeReply").state;
