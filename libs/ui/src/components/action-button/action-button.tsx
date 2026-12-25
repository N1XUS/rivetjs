// ActionButton: a Button that waits for an answer. Its word changes, its icon turns into a circle that goes round, and the circle runs into
// the tick. It keeps the width of its longest word, so nothing beside it moves.
// - The line is MorphButton's (`attachLoaderLine`), the words change like its words (`swapText`, letters hand over to letters).
// - The server renders the first status. Nothing runs before the status changes.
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

type ActionButtonStatus = "idle" | "pending" | "done" | "failed";

interface ActionButtonRootProps extends Omit<ButtonRootProps, "children" | "class" | "isPending" | "isIconOnly"> {
  /** The word on the button. */
  children: string;
  class?: string;
  /** Before the word. The circle and the tick take its place. */
  icon?: Content;
  /**
   * What the button shows. While `"pending"` and `"done"` it cannot be pressed.
   * @default "idle"
   */
  status?: ActionButtonStatus;
  /** @default "Working" */
  pendingLabel?: string;
  /** @default "Done" */
  doneLabel?: string;
  /** @default "Try again" */
  failedLabel?: string;
}

const ActionButtonRoot = (props: ActionButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "doneLabel", "failedLabel", "icon", "pendingLabel", "status"]);
  const status = (): ActionButtonStatus => local.status ?? "idle";
  const first = untrack(status);
  const words = (): string[] => [local.children, local.pendingLabel ?? "Working", local.doneLabel ?? "Done", local.failedLabel ?? "Try again"];
  const word = (): string => words()[["idle", "pending", "done", "failed"].indexOf(status())]!;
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
        // The start and a failure are spoken by the cdk Button (its pending state flips).
        const text = untrack(word);
        void import("@rivetjs/cdk/live-announcer").then((module) => module.announce(text, "polite"));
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
          data-loader-line={first === "pending" ? "spin" : first === "done" ? "check" : undefined}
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

export { ActionButtonRoot };
export type { ActionButtonRootProps, ActionButtonStatus };
