import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { doorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { DoorLockState } from "./context.ts";
import { useLockContext } from "./context.ts";

const SLOTS = doorLockVariants();

/** Props of the block with the words. */
export interface DoorLockTextProps extends ElementProps<"div"> {
  /** The lines, one below the other. @default Status and Hint */
  children?: PartChildren<DoorLockState>;
}

/** Holds the words below the button. */
export const DoorLockText = (props: DoorLockTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { door, isOwnLayout } = useLockContext("DoorLock.Text");
  return (
    <div data-slot="door-lock-text" {...rest} class={composeSlotClassName(SLOTS.text, local.class)}>
      {local.children === undefined ? (
        <>
          <DoorLockStatus />
          <DoorLockHint />
        </>
      ) : (
        renderChildren(local.children, door)
      )}
      {isOwnLayout() ? null : <DoorLockLive />}
    </div>
  );
};

/** Props of the first line of words. */
export interface DoorLockStatusProps extends ElementProps<"span"> {
  /** Words of yours for the state. @default "Locked", "Unlocking", "No answer" */
  children?: PartChildren<DoorLockState>;
}

/** Says how the door is, such as "Locked". */
export const DoorLockStatus = (props: DoorLockStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { door } = useLockContext("DoorLock.Status");
  return (
    <>
      {local.children === undefined ? (
        <StatusLine
          data-slot="door-lock-status"
          {...rest}
          class={composeSlotClassName(SLOTS.status, local.class)}
          words={door.status()}
        />
      ) : (
        <span data-slot="door-lock-status" {...rest} class={composeSlotClassName(SLOTS.status, local.class)}>
          {renderChildren(local.children, door)}
        </span>
      )}
    </>
  );
};

/** Props of the second line of words. */
export interface DoorLockHintProps extends ElementProps<"div"> {
  /** Words of yours for the next step. @default the words, and RetryButton when there is an `onRetry` */
  children?: PartChildren<DoorLockState>;
}

/** Says what the next press does, or how the door is after no answer. */
export const DoorLockHint = (props: DoorLockHintProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { canRetry, door } = useLockContext("DoorLock.Hint");
  return (
    <div data-slot="door-lock-hint" {...rest} class={composeSlotClassName(SLOTS.hint, local.class)}>
      {local.children === undefined ? (
        <>
          <StatusLine words={door.hint()} />
          {canRetry() ? <DoorLockRetryButton /> : null}
        </>
      ) : (
        renderChildren(local.children, door)
      )}
    </div>
  );
};

/** Props of the button that asks the lock once more. */
export interface DoorLockRetryButtonProps extends ElementProps<"button"> {
  /** Words or an icon of yours for the button. @default "Try again" */
  children?: Content;
}

/** Asks the lock again. It is there only while the lock did not answer. */
export const DoorLockRetryButton = (props: DoorLockRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { door, isDisabled, labels } = useLockContext("DoorLock.RetryButton");
  return (
    <>
      {door.isUnanswered() ? (
        <button
          type="button"
          data-slot="door-lock-retry"
          {...rest}
          class={composeSlotClassName(SLOTS.retry, local.class)}
          disabled={isDisabled() || !!local.disabled}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) door.retry();
          }}
        >
          {local.children ?? labels().retry}
        </button>
      ) : null}
    </>
  );
};

/** Tells screen readers how the door is and what the next press does, but not the seconds. */
export const DoorLockLive = (): JSX.Element => {
  const { announcement } = useLockContext("DoorLock");
  return (
    <span role="status" class={SLOTS.live()}>
      {announcement()}
    </span>
  );
};
