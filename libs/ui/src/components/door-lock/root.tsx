import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { doorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
import type { DoorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { createButtonLock } from "./button-lock.ts";
import type { HoldProps } from "./button-lock.ts";
import { DoorLockButton } from "./button.tsx";
import { DoorLockContext } from "./context.ts";
import type { DoorLockContextValue, DoorLockState } from "./context.ts";
import { createCountdown } from "./countdown.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { DoorLockLabels } from "./labels.ts";
import { createLockState } from "./lock-state.ts";
import type { DoorProps } from "./lock-state.ts";
import { DoorLockLive, DoorLockText } from "./text.tsx";
import { createLockWords } from "./words.ts";

/** What an app passes to `DoorLock`: how the door is, and what to do when it should change. */
export interface DoorLockRootProps extends DoorProps, HoldProps, Omit<ElementProps<"div">, "onChange"> {
  /** Name of the door, such as "Front door". Only spoken: with several locks on a page write it next to each one. */
  label: string;
  /** Called by "Try again", which is only there with this handler. */
  onRetry?: () => void;
  /** Seconds after which an open door is locked again. The ring runs down. A lock that does it by itself needs no answer to `onChange`. */
  relockAfter?: number;
  /** Size of the button. `sm` is for a place beside other things. @default "md" */
  size?: DoorLockVariants["size"];
  /** Replaces our English words, all of them or some. */
  labels?: Partial<DoorLockLabels>;
  /** Keeps people from pressing anything. The time of `relockAfter` still runs. */
  isDisabled?: boolean;
  /** The parts, in your order, with anything of yours between them. @default Button and Text */
  children?: PartChildren<DoorLockState>;
}

/** Holds the state of one lock and shares it with the parts inside. */
export const DoorLockRoot = (props: DoorLockRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "children",
    "class",
    "defaultValue",
    "duration",
    "isDisabled",
    "isSilent",
    "isUnanswered",
    "label",
    "labels",
    "onChange",
    "onRetry",
    "relockAfter",
    "size",
    "value",
  ]);
  const state = createLockState(local);
  const { answer, face, put } = state;
  const isConfirming = signal(false);
  const countdown = createCountdown(() => put(true));
  const { seconds } = countdown;

  /** All words, those of the app in place of ours. */
  const labels = (): DoorLockLabels => ({ ...DEFAULT_LABELS, ...local.labels });
  /** Whether people are kept from pressing anything. */
  const isDisabled = (): boolean => !!local.isDisabled;
  /** Name of the door, which only screen readers hear. */
  const label = (): string => local.label;
  const words = createLockWords({ ...state, seconds, isConfirming, isDisabled, labels, label });

  const buttonRef = createRef<HTMLButtonElement>();
  /** The face the page was sent with: a change that wakes the lock is seen as a change. */
  const firstFace = signal(untrack(face));
  const parts = { findButton: buttonRef, firstFace, countdown, isDisabled, isConfirming, put };
  const lock = createButtonLock(local, parts);

  const isRunning = untrack(() => !!local.relockAfter && face() === "unlocked");
  clientEffect(
    () => {
      const next = face();
      // Runs again for a button that comes later.
      buttonRef();
      untrack(() => lock.update(next, local.relockAfter ?? 0));
    },
    // An open door that locks itself counts from the moment it is seen.
    { when: isRunning ? "visible" : "interaction" },
  );
  onCleanup(() => {
    countdown.stop();
    lock.destroy();
  });

  const door: DoorLockState = {
    face,
    isLocked: state.isLocked,
    isConfirming,
    seconds,
    asked: state.asked,
    isUnanswered: state.isUnanswered,
    status: words.status,
    hint: words.hint,
    lock() {
      if (!untrack(isDisabled) && untrack(face) === "unlocked") put(true);
    },
    retry() {
      if (!untrack(isDisabled)) local.onRetry?.();
    },
  };
  const context: DoorLockContextValue = {
    door,
    labels,
    isDisabled,
    canRetry: () => !!local.onRetry,
    buttonName: words.buttonName,
    announcement: words.announcement,
    buttonRef,
    controller: lock.controller,
    isOwnLayout: () => local.children !== undefined,
  };
  return (
    <div
      data-slot="door-lock"
      {...rest}
      class={composeSlotClassName(doorLockVariants({ size: local.size }).base, local.class)}
      data-face={answer()}
      data-state={face()}
    >
      <Provider token={DoorLockContext} value={context}>
        {local.children === undefined ? (
          <>
            <DoorLockButton />
            <DoorLockText />
          </>
        ) : (
          <>
            {renderChildren(local.children, door)}
            <DoorLockLive />
          </>
        )}
      </Provider>
    </div>
  );
};
