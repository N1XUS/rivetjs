import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { StatusLine } from "../../utils/status-line.tsx";
import { useBlind } from "./context.ts";
import type { BlindControlState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `BlindControl.Status`, the line below the window. */
export interface BlindControlStatusProps extends ElementProps<"div"> {
  /** What stands in the line. @default the words, and RetryButton when there is an `onRetry` */
  children?: PartChildren<BlindControlState>;
}

/** How the blind stands, in words. */
export const BlindControlStatus = (props: BlindControlStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { announcement, blind, canRetry, hasOwnLayout } = useBlind("BlindControl.Status");
  return (
    <div data-slot="blind-control-status" {...rest} class={composeSlotClassName(SLOTS.status, local.class)}>
      {local.children === undefined ? (
        <>
          <StatusLine words={blind.text()} isInstant={blind.isHeld()} />
          {canRetry() ? <BlindControlRetryButton /> : null}
        </>
      ) : (
        renderChildren(local.children, blind)
      )}
      {hasOwnLayout() ? null : (
        <span role="status" class={SLOTS.live()}>
          {announcement()}
        </span>
      )}
    </div>
  );
};

/** Props of `BlindControl.RetryButton`, which asks the motor again. */
export interface BlindControlRetryButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default "Try again" */
  children?: Content;
}

/** Asks again. There only while the motor did not answer. */
export const BlindControlRetryButton = (props: BlindControlRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { blind, isDisabled, labels } = useBlind("BlindControl.RetryButton");
  return (
    <>
      {blind.isUnanswered() ? (
        <button
          type="button"
          data-slot="blind-control-retry"
          {...rest}
          class={composeSlotClassName(SLOTS.retry, local.class)}
          disabled={isDisabled() || !!local.disabled}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) blind.retry();
          }}
        >
          {local.children ?? labels().retry}
        </button>
      ) : null}
    </>
  );
};
