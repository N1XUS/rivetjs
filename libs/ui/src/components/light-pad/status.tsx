import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { usePadContext } from "./context.ts";
import type { LightPadPartState, LightPadState } from "./context.ts";

const SLOTS = lightPadVariants();

/** Props of the line under the name of the lamp. */
export interface LightPadStatusProps extends ElementProps<"div"> {
  /** Words of yours for this line. @default the name of the light, or that the lamp did not answer with a RetryButton */
  children?: PartChildren<LightPadPartState>;
}

/** The line below the name. Screen readers hear that the lamp did not answer also without this part. */
export const LightPadStatus = (props: LightPadStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { labels, state } = usePadContext("LightPad.Status");
  /** Draws the words and the button, as we do it without children. */
  const defaultChildren = (): Content => (
    <>
      <StatusLine
        words={state.isUnanswered() ? labels().unanswered : state.name()}
        isInstant={state.isHeld()}
      />
      <LightPadRetryButton />
    </>
  );
  return (
    <div
      data-slot="light-pad-status"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.status, local.class)}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...state, defaultChildren })}
    </div>
  );
};

/** Props of the button that asks the lamp once more. */
export interface LightPadRetryButtonProps extends ElementProps<"button"> {
  /** Words or an icon of yours for the button. @default "Try again" */
  children?: PartChildren<LightPadState>;
}

/** Asks the lamp once more. It is there only after no answer, and with `onRetry`. */
export const LightPadRetryButton = (props: LightPadRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { hasRetry, labels, state } = usePadContext("LightPad.RetryButton");
  return (
    <>
      {state.isUnanswered() && hasRetry() ? (
        <button
          type="button"
          data-slot="light-pad-retry"
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.retry, local.class)}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) state.retry();
          }}
        >
          {local.children === undefined ? labels().retry : renderChildren(local.children, state)}
        </button>
      ) : null}
    </>
  );
};

/** Tells screen readers when the lamp does not answer. */
export const LightPadLive = (): JSX.Element => {
  const { labels, state } = usePadContext("LightPad");
  return (
    <span role="status" class={SLOTS.live()}>
      {state.isUnanswered() ? `${state.label() ?? ""} ${labels().unanswered}`.trim() : ""}
    </span>
  );
};
