import { setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import type { SwipeReplyOptions } from "@rivetjs/cdk/swipe-reply";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { SwipeReplyReaction } from "./reactions.ts";
import type { SwipeReplyRootProps } from "./root.tsx";

/** What the root holds and the controller reads or writes. */
interface ControllerSources {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<SwipeReplyRootProps, "isDisabled" | "isSelectable" | "isSilent" | "onReply">;
  /** The reactions that the bar offers. */
  reactions: () => readonly SwipeReplyReaction[];
  /** Whether the bar is out, for the root to render it. */
  isOpen: Signal<boolean>;
  /** The reaction on the message, held by the app or by the root. */
  reaction: ControlledState<string | null>;
}

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(sources: ControllerSources): SwipeReplyOptions {
  const { props, reactions, isOpen, reaction } = sources;
  const options: SwipeReplyOptions = {
    get onReply() {
      return untrack(() => props.onReply);
    },
    get hasReactions() {
      return untrack(() => reactions().length > 0);
    },
    get isSelectable() {
      return untrack(() => props.isSelectable);
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    onOpenChange: (isOn) => isOpen.set(isOn),
    onReact: (next) => setControlledValue(reaction, next),
  };
  return options;
}
