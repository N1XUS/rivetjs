import { Button } from "@rivetjs/cdk/button";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { ButtonState } from "./button-state.ts";
import { wordOf } from "./labels.ts";
import type { MorphButtonRootProps } from "./root.tsx";

const SLOTS = morphButtonVariants();

/** What the root hands to the button itself. */
interface IdleButtonProps {
  /** Names the text that says why it failed. */
  errorId: string;
  /** The live props of the root that belong to the button. */
  content: Pick<
    MorphButtonRootProps,
    "buttonProps" | "children" | "icon" | "isDisabled" | "labels" | "renderError"
  >;
  /** The status, and what a press does. */
  button: ButtonState;
}

/**
 * The real button with its label. It is the Button of the cdk: of two quick taps on two buttons Safari sends the first one no `click`,
 * and a cdk press sends it itself.
 */
export const IdleButton = (props: IdleButtonProps): JSX.Element => {
  const { content, button, errorId } = props;
  const { shared, isWaiting } = button;

  /** The label for a screen reader: at rest what stands on the button, else the word of the status. */
  const spokenLabel = () =>
    shared.status() === "idle"
      ? content.buttonProps?.["aria-label"]
      : wordOf(content.labels, shared.status());

  /** Points to the descriptions of the app, and to the reason after a failure. */
  const describedBy = (): string | undefined => {
    const hasReason = shared.status() === "failed" && (shared.error() || content.renderError);
    const ids = [content.buttonProps?.["aria-describedby"], hasReason ? errorId : undefined];
    return ids.filter(Boolean).join(" ") || undefined;
  };
  return (
    <Button
      data-slot="morph-button-idle"
      {...content.buttonProps}
      class={composeSlotClassName(SLOTS.idle, content.buttonProps?.class)}
      data-morph-press=""
      isDisabled={content.isDisabled && !isWaiting()}
      aria-disabled={isWaiting() ? "true" : undefined}
      aria-label={spokenLabel()}
      aria-describedby={describedBy()}
      onClick={button.click}
      onPress={button.press}
    >
      {content.icon !== undefined ? (
        <span class={SLOTS.icon()} data-morph-icon="">
          {content.icon}
        </span>
      ) : null}
      <span class={SLOTS.label()} data-morph-label="">
        {content.children}
      </span>
    </Button>
  );
};
