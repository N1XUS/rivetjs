import { attachLoaderLine, LOADER_CHECK, LOADER_REST } from "@rivetjs/cdk/morph-button";
import type { LoaderLine } from "@rivetjs/cdk/morph-button";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { actionButtonVariants } from "../../../styles/src/components/action-button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";

const SLOTS = actionButtonVariants();

/** What the button waits for, or how it went. */
type ActionButtonStatus = "idle" | "pending" | "done" | "failed";

/** The order in which the words of the button stand. */
const STATUSES: ActionButtonStatus[] = ["idle", "pending", "done", "failed"];

/** What the line of the icon shows when the button starts with a status. */
const FIRST_LINES: Partial<Record<ActionButtonStatus, "spin" | "check">> = { pending: "spin", done: "check" };

/** Props of the button. Size, variant and the rest are those of `Button`. */
interface ActionButtonRootProps extends Omit<
  ButtonRootProps,
  "children" | "class" | "isPending" | "isIconOnly"
> {
  /** The word on the button at rest. */
  children: string;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A sign before the word. The circle and the tick take its place. */
  icon?: Content;
  /** What the button shows. While `"pending"` and `"done"` it cannot be pressed. @default "idle" */
  status?: ActionButtonStatus;
  /** The word while the button waits. @default "Working" */
  pendingLabel?: string;
  /** The word when it has worked. @default "Done" */
  doneLabel?: string;
  /** The word when it has failed. @default "Try again" */
  failedLabel?: string;
}

/**
 * A button that waits for an answer: its icon turns into a circle and the circle into a tick. It is as wide as
 * its longest word from the start, so nothing beside it moves.
 */
const ActionButtonRoot = (props: ActionButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "doneLabel",
    "failedLabel",
    "icon",
    "pendingLabel",
    "status",
  ]);
  /** The status of the app, `"idle"` without one. */
  const status = (): ActionButtonStatus => local.status ?? "idle";
  const first = untrack(status);
  const firstLine = FIRST_LINES[first];
  /** The words of all statuses, in the order of `STATUSES`. */
  const words = (): string[] => [
    local.children,
    local.pendingLabel ?? "Working",
    local.doneLabel ?? "Done",
    local.failedLabel ?? "Try again",
  ];
  /** The word that shows now. */
  const word = (): string => words()[STATUSES.indexOf(status())]!;
  const loader = createRef<SVGSVGElement>();
  let line: LoaderLine | undefined;
  let shown = first;
  clientEffect(
    () => {
      const next = status();
      const svg = loader();
      if (!svg || next === shown) return;
      shown = next;
      line ??= attachLoaderLine(svg);
      if (next === "pending") line.spin();
      else if (next === "done") {
        line.land();
        announce(untrack(word));
      } else line.leave();
    },
    { when: "interaction" },
  );
  onCleanup(() => line?.destroy());

  return (
    <ButtonRoot
      {...(rest as ButtonRootProps)}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isPending={status() === "pending" || status() === "done"}
      data-status={status()}
      data-slot="action-button"
    >
      <span class={SLOTS.icon()} aria-hidden="true">
        {local.icon}
        <svg
          ref={loader}
          class={SLOTS.loader()}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          data-loader-line={firstLine}
        >
          {first === "done" ? <path d={LOADER_CHECK} /> : <path {...LOADER_REST} />}
        </svg>
      </span>
      <span class={SLOTS.room()}>
        <TextSwapRoot class={SLOTS.word()} animation="status">
          {word()}
        </TextSwapRoot>
        {words().map((text) => (
          <span class={SLOTS.size()} aria-hidden="true">
            {text}
          </span>
        ))}
      </span>
    </ButtonRoot>
  );
};

/** Says that it has worked. The start and a failure are said by the `Button`, whose pending state changes then. */
const announce = (text: string): void => {
  void import("@rivetjs/cdk/live-announcer").then((module) => module.announce(text, "polite"));
};

export { ActionButtonRoot };
export type { ActionButtonRootProps, ActionButtonStatus };
