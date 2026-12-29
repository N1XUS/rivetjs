import type { MorphButtonOptions } from "@rivetjs/cdk/morph-button";
import { untrack } from "@rivetjs/reactivity";

import { amountText } from "./labels.ts";
import type { MorphButtonRootProps } from "./root.tsx";

/** The props of the root that the controller asks for when it needs them. */
type ControllerProps = Pick<
  MorphButtonRootProps,
  "align" | "errorSide" | "formatProgress" | "side" | "textAnimation"
>;

/** Connects the controller to the props of the root. Getters keep a live prop live, and nothing here follows it. */
export function createControllerOptions(props: ControllerProps, onClose: () => boolean): MorphButtonOptions {
  const options: MorphButtonOptions = {
    get align() {
      return untrack(() => props.align);
    },
    get side() {
      return untrack(() => props.side);
    },
    get errorSide() {
      return untrack(() => props.errorSide);
    },
    get textAnimation() {
      return untrack(() => props.textAnimation);
    },
    format: (percent) => untrack(() => amountText(percent, props.formatProgress)),
    onStatusChange: onClose,
  };
  return options;
}
