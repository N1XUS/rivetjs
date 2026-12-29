import { Icon } from "@rivetjs/kit/icon";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert } from "lucide";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import type { ApprovalCardPartProps, ClassProps } from "./types.ts";

const SLOTS = approvalCardVariants();

/** Everything that folds away once the card is settled. */
export const ApprovalCardBody = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { flow } = useCard("ApprovalCard.Body");
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      aria-busy={flow.isSubmitting() ? "true" : undefined}
      data-open={flow.isSettled() ? undefined : "true"}
      data-slot="approval-card-body"
      inert={flow.isSettled()}
    >
      <div class={SLOTS.foldInner()}>{local.children}</div>
    </div>
  );
};

/** What is being approved: a command, a diff summary, a table. */
export const ApprovalCardContent = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)} data-slot="approval-card-content">
      {local.children}
    </div>
  );
};

/** Props of a command, which takes every attribute of `code`. */
export interface ApprovalCardCommandProps extends ElementProps<"code"> {
  /** The command as it will run, in one string. */
  command: string;
  /** Pieces of the command to look at twice: "--force". Each stays on one line. */
  risks?: readonly string[];
}

/** A command, for `ApprovalCard.Content`. A long one wraps between its words. */
export const ApprovalCardCommand = (props: ApprovalCardCommandProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "command", "risks"]);
  /** The command in pieces, where each odd one is a risk. */
  const pieces = (): string[] => splitAtRisks(local.command, local.risks ?? []);
  return (
    <code
      data-slot="approval-card-command"
      dir="ltr"
      {...rest}
      class={composeSlotClassName(SLOTS.command, local.class)}
    >
      <For each={() => pieces().map((_, index) => index)} by={(index: number) => index}>
        {(index: () => number) => (
          <span class={index() % 2 ? SLOTS.risk() : undefined}>{pieces()[index()] ?? ""}</span>
        )}
      </For>
    </code>
  );
};

/** Cuts a command around its risks: the odd pieces are the risks. Longer ones go first, they may contain shorter ones. */
const splitAtRisks = (command: string, given: readonly string[]): string[] => {
  const risks = given.filter(Boolean).sort((a, b) => b.length - a.length);
  if (!risks.length) return [command];
  const patterns = risks.map((risk) => risk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return command.split(new RegExp(`(${patterns.join("|")})`));
};

/** What a function child of `Error` can read and do. */
export interface ApprovalCardErrorState {
  /** Why the action failed, as the app rejected it. */
  error: () => unknown;
  /** Runs the action that failed once more. */
  retry: () => void;
}

/** Props of the line that says what went wrong. */
export interface ApprovalCardErrorProps extends Omit<ApprovalCardPartProps, "children"> {
  /** Lucide's CircleAlert unless you give your own; `null` for none. */
  icon?: Content | null;
  /** Replaces the text of `labels.error`. A function gets the reason and `retry`, which runs the action again. */
  children?: Content | ((state: ApprovalCardErrorState) => Content);
}

/** Says that taking back the answer failed. The body is folded then, so this line stands outside of it. */
export const ApprovalCardUndoError = (props: ApprovalCardErrorProps): JSX.Element => {
  const { flow } = useCard("ApprovalCard.UndoError");
  return <>{flow.isSettled() && <ApprovalCardError data-slot="approval-card-undo-error" {...props} />}</>;
};

/** Says that the last action failed, until the next one starts. In the body it is seen while the card asks, outside of it also later. */
export const ApprovalCardError = (props: ApprovalCardErrorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "icon"]);
  const { flow, words } = useCard("ApprovalCard.Error");
  let last: unknown;
  /** Keeps the reason while the line folds away. */
  const reason = (): unknown => (last = flow.error() ?? last);
  /** Our words for the reason, nothing before the first failure. */
  const text = (): string | null => (reason() === undefined ? null : words.error(reason()));
  return (
    <div
      data-slot="approval-card-error"
      {...rest}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      data-open={flow.error() === undefined ? undefined : "true"}
      inert={flow.error() === undefined}
    >
      <div class={SLOTS.foldInner()}>
        <div class={SLOTS.error()}>
          {local.icon !== null && (
            <span class={SLOTS.errorIcon()} aria-hidden="true">
              {local.icon ?? <Icon icon={CircleAlert} size={16} />}
            </span>
          )}
          <div class={SLOTS.errorText()}>
            {local.children == null
              ? text()
              : renderChildren(local.children, { error: reason, retry: () => flow.retry() })}
          </div>
        </div>
      </div>
    </div>
  );
};
