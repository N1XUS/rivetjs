import { isApprovalSettled } from "@rivetjs/cdk/approval";
import type { ApprovalSettledStatus } from "@rivetjs/cdk/approval";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { RunMark } from "../../utils/run-mark.tsx";
import { ApprovalCardUndoButton } from "./buttons.tsx";
import { useCard } from "./context.ts";
import { markOf } from "./status-mark.ts";
import type { ApprovalCardPartProps } from "./types.ts";

const SLOTS = approvalCardVariants();

/** Draws the text of the line from the answer. */
type DrawResult = (status: ApprovalSettledStatus) => Content;

/** Props of the line that is left of a card without a header. */
export interface ApprovalCardResultProps extends Omit<ApprovalCardPartProps, "children"> {
  /** What was approved, after the status word. Answers are listed by default. */
  detail?: Content;
  /** A tick or a bar unless you give your own; `null` for none. */
  icon?: Content | null;
  /** Replaces the text; a function gets the status. */
  children?: Content | DrawResult;
}

/** The one line a card without a header folds into. */
export const ApprovalCardResult = (props: ApprovalCardResultProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "detail", "icon"]);
  const { flow, words } = useCard("ApprovalCard.Result");
  let last: ApprovalSettledStatus = "approved";
  /** Keeps the last answer while the line folds away. */
  const shown = (): ApprovalSettledStatus => {
    const status = flow.status();
    return isApprovalSettled(status) ? (last = status) : last;
  };
  /** What stands after the status word: the answers, or what the app named. */
  const detail = (): Content => words.answers() || local.detail;
  /** Our two words, or the text of the app. */
  const text = (): Content => {
    const children = local.children;
    if (typeof children === "function" && !isSlot(children)) return (children as DrawResult)(shown());
    if (children != null) return children as Content;
    return (
      <>
        <span class={SLOTS.resultLabel()}>
          {words.result(shown())}
          {detail() != null && ":"}
        </span>{" "}
        <span class={SLOTS.resultDetail()}>{detail()}</span>
      </>
    );
  };
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      data-open={flow.isSettled() ? "true" : undefined}
      data-slot="approval-card-result"
      inert={!flow.isSettled()}
    >
      <div class={SLOTS.foldInner()}>
        <div class={SLOTS.result()} data-status={shown()}>
          {local.icon !== null && (
            <span class={SLOTS.resultIcon()} aria-hidden="true">
              {local.icon ?? <RunMark status={markOf(flow.status())} />}
            </span>
          )}
          <div class={SLOTS.resultText()}>{text()}</div>
          <ApprovalCardUndoButton />
        </div>
      </div>
    </div>
  );
};
