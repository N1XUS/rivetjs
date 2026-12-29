import type { HoldButtonOptions } from "@rivetjs/cdk/hold-button";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { HoldButtonRootProps } from "./hold-button.tsx";
import { messageFor } from "./labels.ts";
import type { LabelOf } from "./labels.ts";

/** The props of the root that the controller reads, live. */
type ControllerProps = Pick<
  HoldButtonRootProps,
  "duration" | "isDisabled" | "isSilent" | "onHold" | "onStateChange" | "resetAfter"
>;

/** Connects the controller to the props of the root. Getters keep a live prop live. */
export function createControllerOptions(
  props: ControllerProps,
  message: Signal<string>,
  label: LabelOf,
): HoldButtonOptions {
  const options: HoldButtonOptions = {
    get duration() {
      return untrack(() => props.duration);
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    get resetAfter() {
      return untrack(() => props.resetAfter);
    },
    onHold: () => props.onHold?.(),
    onStateChange(state, error) {
      message.set(messageFor(label, state, error));
      props.onStateChange?.(state, error);
    },
  };
  return options;
}
