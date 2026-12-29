import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import type { ButtonState } from "./button-state.ts";
import { wordOf } from "./labels.ts";
import type { MorphButtonRootProps } from "./root.tsx";

const SLOTS = morphButtonVariants();

/** What the root hands to the text of a failure. */
interface FailureReasonProps {
  /** Names the text, so that the button can point to it. */
  id: string;
  /** The live props of the root with the texts. */
  texts: Pick<MorphButtonRootProps, "labels" | "renderError">;
  /** The status and the last failure. */
  button: ButtonState;
}

/** Why it failed, next to the button. The hidden word gives it the width of the button it stands beside. */
export const FailureReason = (props: FailureReasonProps): JSX.Element => {
  const { texts, button } = props;
  const { shared, hasFailed } = button;

  /** The text of the failure, or what the app draws in its place once there was one. */
  const drawn = (): Content => {
    if (!texts.renderError) return shared.error();
    return hasFailed() ? texts.renderError(shared) : "";
  };
  return (
    <div class={SLOTS.reason()}>
      <span class={SLOTS.size()} data-size="failed" aria-hidden="true">
        {wordOf(texts.labels, "failed")}
      </span>
      {/* One binding, not a condition: a resumed page wrote the first words into the comment that marks an empty branch. */}
      <p id={props.id} class={SLOTS.error()} data-slot="morph-button-error" data-morph-error="">
        {drawn()}
      </p>
    </div>
  );
};
