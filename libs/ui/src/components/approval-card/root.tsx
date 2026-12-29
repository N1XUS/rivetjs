import { createApproval } from "@rivetjs/cdk/approval";
import type {
  ApprovalAnswers,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "@rivetjs/cdk/approval";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ApprovalCardContext, questionId } from "./context.ts";
import type { ApprovalCardContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ApprovalCardLabels } from "./labels.ts";
import type { ApprovalCardPartProps, ApprovalCardTone, ApprovalCardWords } from "./types.ts";
import { createWords } from "./words.ts";

const SLOTS = approvalCardVariants();

/** What an app passes to `ApprovalCard.Root` to ask, and to act on the answer. */
export interface ApprovalCardRootProps extends Omit<ApprovalCardPartProps, "onSubmit"> {
  /** What the agent asks for; names the card. With a title of your own markup, pass `aria-label`. */
  title?: string;
  /** One line under the title that explains more. */
  description?: string;
  /** Title of the settled card. @default the status word of `labels`; with `title` after it when there is no second line */
  result?: ApprovalCardWords;
  /** Second line of the settled card, when it had a `description`. @default `title`, or the answers */
  resultDescription?: ApprovalCardWords;
  /** `"danger"` for an action that cannot be undone: red icon tile and Approve button. @default "default" */
  tone?: ApprovalCardTone;
  /** Asks questions instead of permission: one per step, then Submit. */
  questions?: readonly ApprovalQuestion[];
  /** Controlled status: a value, an accessor or a two-way Signal. */
  status?: ApprovalStatus | (() => ApprovalStatus);
  /** The status to start with when the card holds it. @default "pending" */
  defaultStatus?: ApprovalStatus;
  /** Called with every new status, also when it is controlled. */
  onStatusChange?: (status: ApprovalStatus) => void;
  /** Controlled answers by question id: a value, an accessor or a two-way Signal. */
  answers?: ApprovalAnswers | (() => ApprovalAnswers);
  /** The answers to start with when the card holds them. @default {} */
  defaultAnswers?: ApprovalAnswers;
  /** Called with all answers each time one of them changes. */
  onAnswersChange?: (answers: ApprovalAnswers) => void;
  /** Controlled index of the shown question, from 0: a value, an accessor or a two-way Signal. */
  step?: number | (() => number);
  /** The question to start with when the card holds the step. @default 0 */
  defaultStep?: number;
  /** Called when another question is shown, with its index. */
  onStepChange?: (step: number) => void;
  /** Pause between a choice and the next question, in ms. @default 240 */
  autoAdvanceDelay?: number;
  /** Every question is answered. A returned promise keeps the card busy; a rejection shows the error and lets the person try again. */
  onSubmit?: (answers: ApprovalAnswers) => unknown;
  /** Shows the Approve button. May return a promise, as `onSubmit`. Gets the `detail` of the button that was pressed. */
  onApprove?: (detail?: unknown) => unknown;
  /** Shows the Reject button. May return a promise, as `onSubmit`. */
  onReject?: () => unknown;
  /** Shows the Request changes button. May return a promise, as `onSubmit`. */
  onRequestChanges?: () => unknown;
  /** Shows Undo on the settled card, which then asks again. May return a promise. */
  onUndo?: (status: ApprovalSettledStatus) => unknown;
  /** Shows the close button. The card stays: remove it in the handler. */
  onDismiss?: () => void;
  /** What stands on the button that says yes. @default "Approve" */
  approveLabel?: Content;
  /** What stands on the button that hands in the answers. @default "Submit response" */
  submitLabel?: Content;
  /** Replaces our other English words, all of them or some. */
  labels?: Partial<ApprovalCardLabels>;
}

const ROOT_PROPS = [
  "class",
  "children",
  "ref",
  "title",
  "description",
  "result",
  "resultDescription",
  "tone",
  "questions",
  "status",
  "defaultStatus",
  "onStatusChange",
  "answers",
  "defaultAnswers",
  "onAnswersChange",
  "step",
  "defaultStep",
  "onStepChange",
  "autoAdvanceDelay",
  "onSubmit",
  "onApprove",
  "onReject",
  "onRequestChanges",
  "onUndo",
  "onDismiss",
  "approveLabel",
  "submitLabel",
  "labels",
  "aria-label",
  "aria-labelledby",
] as const;

/** Holds the flow and draws only what you put inside. */
export const ApprovalCardRoot = (props: ApprovalCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ROOT_PROPS);
  /** Looks up a text: the one of the app, or ours. */
  const label: ApprovalCardContextValue["label"] = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  const flow = createApproval({
    questions: () => local.questions,
    status: accessorIfLive(local, "status") as ApprovalCardRootProps["status"],
    defaultStatus: local.defaultStatus,
    onStatusChange: local.onStatusChange,
    answers: accessorIfLive(local, "answers") as ApprovalCardRootProps["answers"],
    defaultAnswers: local.defaultAnswers,
    onAnswersChange: local.onAnswersChange,
    step: accessorIfLive(local, "step") as ApprovalCardRootProps["step"],
    defaultStep: local.defaultStep,
    onStepChange: local.onStepChange,
    autoAdvanceDelay: local.autoAdvanceDelay,
    onSubmit: local.onSubmit,
    onApprove: local.onApprove,
    onUndo: local.onUndo,
    onReject: local.onReject,
    onRequestChanges: local.onRequestChanges,
    announceStatus: (status) => words.result(status),
    announceError: (error) => words.error(error),
  });
  const id = resumedId();
  const words = createWords({ props: local, flow, label, locale: useLocale().locale });
  const card: ApprovalCardContextValue = {
    flow,
    id,
    label,
    words,
    tone: () => local.tone ?? "default",
    approveLabel: () => local.approveLabel ?? "Approve",
    submitLabel: () => local.submitLabel ?? "Submit response",
    has: {
      approve: !!local.onApprove,
      reject: !!local.onReject,
      requestChanges: !!local.onRequestChanges,
      undo: !!local.onUndo,
    },
    dismiss: local.onDismiss,
  };

  /** Finds what names the card: the app, its title, or else the shown question. */
  const labelledBy = (): string | undefined => {
    const given = local["aria-labelledby"] as string | undefined;
    if (given !== undefined || local["aria-label"] !== undefined) return given;
    if (local.title !== undefined) return `${id}-title`;
    const question = flow.question();
    return question && questionId(card, question);
  };
  const root = createRef<HTMLDivElement>();
  clientEffect(() => flow.follow(root()), { when: "interaction" });
  return (
    <Provider token={ApprovalCardContext} value={card}>
      <div
        {...rest}
        ref={(element) => {
          bindRef(element, root as never);
          bindRef(element, local.ref as never);
        }}
        class={composeSlotClassName(SLOTS.base, local.class)}
        role="group"
        tabIndex={-1}
        aria-label={local["aria-label"]}
        aria-labelledby={labelledBy()}
        data-approval=""
        data-dismissible={card.dismiss ? "true" : undefined}
        data-status={flow.status()}
        data-tone={card.tone()}
        data-slot="approval-card"
      >
        {local.children}
      </div>
    </Provider>
  );
};
