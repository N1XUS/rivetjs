// ApprovalCard: asks a person before an agent goes on: permission (approve / reject / request changes) or questions, one at
// a time. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Behaviour (steps, answers, auto-advance, async actions, focus, speech) = `@rivetjs/cdk/approval`; the root provides the flow,
//   the parts are its markup. `ApprovalCard` is the preset, `ApprovalCard.Root` the empty card for an own layout.
// - Nothing is mounted or removed when the card changes: every question, the body and the result line are rendered and folded
//   (`grid-template-rows` 0fr ↔ 1fr + opacity, `inert` while closed). Height and content blend, a change midway turns around, and
//   the server markup is complete.
// - A settled card holds its last result while it unfolds again (`last…` in the parts), so the line never empties mid-motion.
import { approvalAnswerLabels, createApproval, isApprovalSettled } from "@rivetjs/cdk/approval";
import type { Approval, ApprovalAction, ApprovalAnswers, ApprovalOption, ApprovalQuestion, ApprovalSettledStatus, ApprovalStatus } from "@rivetjs/cdk/approval";
import { resumedId } from "@rivetjs/cdk/id";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { ArrowLeft, CircleAlert, CircleCheck, CircleX, CornerDownRight, ShieldAlert } from "lucide";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { CheckboxContent, CheckboxControl, CheckboxIndicator, CheckboxRoot } from "../checkbox/checkbox.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { InputRoot } from "../input/input.tsx";
import { RadioGroupRoot } from "../radio-group/radio-group.tsx";
import { RadioContent, RadioControl, RadioIndicator, RadioRoot } from "../radio/radio.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = approvalCardVariants();

/** Texts of the card. Every one has an English default. */
interface ApprovalCardLabels {
  /** @default "Reject" */
  reject: string;
  /** @default "Request changes" */
  requestChanges: string;
  /** @default "Back" */
  back: string;
  /** @default "Next" */
  next: string;
  /** Accessible name of the close button. @default "Dismiss" */
  dismiss: string;
  /** Own answer field of a question without `customPlaceholder`. @default "Something else" */
  custom: string;
  /** @default (step, total) => `${step} of ${total}` */
  step: (step: number, total: number) => string;
  /** @default "That did not work. Please try again." */
  error: string | ((error: unknown) => string);
  /** @default "Approved" */
  approved: string;
  /** @default "Rejected" */
  rejected: string;
  /** @default "Changes requested" */
  changesRequested: string;
  /** @default "Answered" */
  answered: string;
}

const LABELS: ApprovalCardLabels = {
  reject: "Reject",
  requestChanges: "Request changes",
  back: "Back",
  next: "Next",
  dismiss: "Dismiss",
  custom: "Something else",
  step: (step, total) => `${step} of ${total}`,
  error: "That did not work. Please try again.",
  approved: "Approved",
  rejected: "Rejected",
  changesRequested: "Changes requested",
  answered: "Answered",
};

const STATUS_LABEL = {
  approved: "approved",
  rejected: "rejected",
  "changes-requested": "changesRequested",
  answered: "answered",
} as const satisfies Record<ApprovalSettledStatus, keyof ApprovalCardLabels>;

const STATUS_ICON: Record<ApprovalSettledStatus, IconNode> = {
  approved: CircleCheck,
  rejected: CircleX,
  "changes-requested": CornerDownRight,
  answered: CircleCheck,
};

type ApprovalCardTone = "default" | "danger";

interface ApprovalCardContext {
  flow: Approval;
  id: string;
  label: <K extends keyof ApprovalCardLabels>(key: K) => ApprovalCardLabels[K];
  tone: () => ApprovalCardTone;
  approveLabel: () => Content;
  submitLabel: () => Content;
  /** Actions that have a handler: only these get a button. */
  has: { approve: boolean; reject: boolean; requestChanges: boolean };
  dismiss: (() => void) | undefined;
}

const ApprovalCardContext = createContext<ApprovalCardContext | null>(null);

const useCard = (): ApprovalCardContext => {
  const card = useContext(ApprovalCardContext);
  if (!card) throw new Error("ApprovalCard parts must be rendered inside ApprovalCard.Root.");
  return card;
};

const questionId = (card: ApprovalCardContext, question: ApprovalQuestion): string => `${card.id}-${question.id}`;
const errorText = (card: ApprovalCardContext, error: unknown): string => {
  const label = card.label("error");
  return typeof label === "function" ? label(error) : label;
};

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "title"> & { class?: string; children?: Content };
type TextProps = Omit<JSX.IntrinsicElements["p"], "class" | "children"> & { class?: string; children?: Content };

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/
interface ApprovalCardRootProps extends Omit<DivProps, "onSubmit"> {
  /** `"danger"` for an action that cannot be undone: red icon tile and Approve button. @default "default" */
  tone?: ApprovalCardTone;
  /** Ask questions instead of permission: one per step, then Submit. */
  questions?: readonly ApprovalQuestion[];
  /** Controlled status: a value, an accessor or a two-way Signal. */
  status?: ApprovalStatus | (() => ApprovalStatus);
  /** @default "pending" */
  defaultStatus?: ApprovalStatus;
  onStatusChange?: (status: ApprovalStatus) => void;
  /** Controlled answers by question id: a value, an accessor or a two-way Signal. */
  answers?: ApprovalAnswers | (() => ApprovalAnswers);
  /** @default {} */
  defaultAnswers?: ApprovalAnswers;
  onAnswersChange?: (answers: ApprovalAnswers) => void;
  /** Controlled index of the shown question, from 0: a value, an accessor or a two-way Signal. */
  step?: number | (() => number);
  /** @default 0 */
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Pause between a choice and the next question, in ms. @default 240 */
  autoAdvanceDelay?: number;
  /** Every question is answered. A returned promise keeps the card busy; a rejection shows the error and lets the person try again. */
  onSubmit?: (answers: ApprovalAnswers) => unknown;
  /** Shows the Approve button. May return a promise, as `onSubmit`. */
  onApprove?: () => unknown;
  /** Shows the Reject button. May return a promise, as `onSubmit`. */
  onReject?: () => unknown;
  /** Shows the Request changes button. May return a promise, as `onSubmit`. */
  onRequestChanges?: () => unknown;
  /** Shows the close button. The card stays: remove it in the handler. */
  onDismiss?: () => void;
  /** @default "Approve" */
  approveLabel?: Content;
  /** @default "Submit response" */
  submitLabel?: Content;
  /** Other texts, for translation. */
  labels?: Partial<ApprovalCardLabels>;
}

const ROOT_KEYS = [
  "class",
  "children",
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
  "onDismiss",
  "approveLabel",
  "submitLabel",
  "labels",
  "aria-label",
  "aria-labelledby",
] as const;

const ApprovalCardRoot = (props: ApprovalCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ROOT_KEYS);
  const label: ApprovalCardContext["label"] = (key) => local.labels?.[key] ?? LABELS[key];
  const flow = createApproval({
    questions: () => local.questions,
    status: accessorIfLive(local, "status") as ApprovalStatus | (() => ApprovalStatus) | undefined,
    defaultStatus: local.defaultStatus,
    onStatusChange: local.onStatusChange,
    answers: accessorIfLive(local, "answers") as ApprovalAnswers | (() => ApprovalAnswers) | undefined,
    defaultAnswers: local.defaultAnswers,
    onAnswersChange: local.onAnswersChange,
    step: accessorIfLive(local, "step") as number | (() => number) | undefined,
    defaultStep: local.defaultStep,
    onStepChange: local.onStepChange,
    autoAdvanceDelay: local.autoAdvanceDelay,
    onSubmit: local.onSubmit,
    onApprove: local.onApprove,
    onReject: local.onReject,
    onRequestChanges: local.onRequestChanges,
    announceStatus: (status) => label(STATUS_LABEL[status]),
    announceError: (error) => errorText(card, error),
  });
  const id = resumedId();
  const card: ApprovalCardContext = {
    flow,
    id,
    label,
    tone: () => local.tone ?? "default",
    approveLabel: () => local.approveLabel ?? "Approve",
    submitLabel: () => local.submitLabel ?? "Submit response",
    has: { approve: !!local.onApprove, reject: !!local.onReject, requestChanges: !!local.onRequestChanges },
    dismiss: local.onDismiss,
  };
  // The card is named by what it asks: the shown question, else its title.
  const labelledBy = (): string | undefined => {
    if (local["aria-labelledby"] !== undefined || local["aria-label"] !== undefined) return local["aria-labelledby"] as string | undefined;
    const question = flow.question();
    return question ? questionId(card, question) : `${id}-title`;
  };
  const root = createRef<HTMLDivElement>();
  clientEffect(() => flow.follow(root()), { when: "interaction" });
  const body = () => (
    <div
      {...rest}
      ref={root}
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
  );
  return (
    <Provider token={ApprovalCardContext} value={card}>
      {body()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Body and header
 * -----------------------------------------------------------------------------------------------*/
/** Everything that folds away once the card is settled. */
const ApprovalCardBody = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { flow } = useCard();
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

/** Row with the icon tile, the title and the description. */
const ApprovalCardHeader = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.header, local.class)} data-slot="approval-card-header">
      {local.children}
    </div>
  );
};

interface ApprovalCardIconProps {
  /** Lucide icon. @default ShieldAlert */
  icon?: IconNode;
  class?: string;
}

/** Tinted tile; the tone of the card sets its colour. */
const ApprovalCardIcon = (props: ApprovalCardIconProps): JSX.Element => (
  <span class={composeSlotClassName(SLOTS.icon, props.class)} aria-hidden="true" data-slot="approval-card-icon">
    <Icon icon={props.icon ?? ShieldAlert} size={16} />
  </span>
);

/** Names the card for assistive technology. */
const ApprovalCardTitle = (props: TextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "id"]);
  const card = useCard();
  return (
    <p
      {...rest}
      id={(local.id as string | undefined) ?? `${card.id}-title`}
      class={composeSlotClassName(SLOTS.title, local.class)}
      data-slot="approval-card-title"
    >
      {local.children}
    </p>
  );
};

const ApprovalCardDescription = (props: TextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <p {...rest} class={composeSlotClassName(SLOTS.description, local.class)} data-slot="approval-card-description">
      {local.children}
    </p>
  );
};

/** What is being approved: a command, a diff summary, a table. */
const ApprovalCardContent = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)} data-slot="approval-card-content">
      {local.children}
    </div>
  );
};

/** Close button in the corner. Renders nothing without `onDismiss`. */
const ApprovalCardDismissButton = (props: { class?: string }): JSX.Element | null => {
  const card = useCard();
  const dismiss = card.dismiss;
  if (!dismiss) return null;
  return (
    <CloseButtonRoot
      aria-label={card.label("dismiss")}
      class={composeSlotClassName(SLOTS.dismiss, props.class)}
      isDisabled={card.flow.isSubmitting()}
      onPress={() => dismiss()}
    />
  );
};

/* -------------------------------------------------------------------------------------------------
 * Questions
 * -----------------------------------------------------------------------------------------------*/
const NO_OPTIONS: readonly ApprovalOption[] = [];

interface QuestionProps {
  question: ApprovalQuestion;
}

const ApprovalCardOptions = (props: QuestionProps): JSX.Element => {
  const card = useCard();
  const { flow } = card;
  const question = (): ApprovalQuestion => props.question;
  const options = (): readonly ApprovalOption[] => question().options ?? NO_OPTIONS;
  const titleId = (): string => questionId(card, question());
  const describedBy = (): string | undefined => (question().description === undefined ? undefined : `${titleId()}-description`);
  if (question().multiple)
    return (
      <CheckboxGroup
        variant="secondary"
        aria-labelledby={titleId()}
        aria-describedby={describedBy()}
        class={SLOTS.options()}
        isReadOnly={flow.isSubmitting()}
        value={flow.answer(question().id).values as string[]}
        onChange={(values: string[]) => flow.choose(question().id, values)}
      >
        <For each={options} by={(option: ApprovalOption) => option.value}>
          {(option: () => ApprovalOption) => (
            <CheckboxRoot value={option().value} isDisabled={option().disabled} class={SLOTS.option()}>
              <CheckboxContent>
                <CheckboxControl>
                  <CheckboxIndicator />
                </CheckboxControl>
                {option().label}
              </CheckboxContent>
              {option().description !== undefined && <DescriptionRoot>{option().description}</DescriptionRoot>}
            </CheckboxRoot>
          )}
        </For>
      </CheckboxGroup>
    );
  return (
    <RadioGroupRoot
      variant="secondary"
      aria-labelledby={titleId()}
      aria-describedby={describedBy()}
      class={SLOTS.options()}
      isReadOnly={flow.isSubmitting()}
      value={flow.answer(question().id).values[0] ?? null}
      onChange={(value: string) => flow.choose(question().id, [value])}
    >
      <For each={options} by={(option: ApprovalOption) => option.value}>
        {(option: () => ApprovalOption) => (
          <RadioRoot value={option().value} isDisabled={option().disabled} class={SLOTS.option()}>
            <RadioContent>
              <RadioControl>
                <RadioIndicator />
              </RadioControl>
              {option().label}
            </RadioContent>
            {option().description !== undefined && <DescriptionRoot>{option().description}</DescriptionRoot>}
          </RadioRoot>
        )}
      </For>
    </RadioGroupRoot>
  );
};

const ApprovalCardCustomAnswer = (props: QuestionProps): JSX.Element => {
  const { flow, label } = useCard();
  const question = (): ApprovalQuestion => props.question;
  return (
    <InputRoot
      variant="secondary"
      fullWidth
      class={SLOTS.custom()}
      aria-label={question().customPlaceholder ?? label("custom")}
      placeholder={question().customPlaceholder ?? label("custom")}
      readOnly={flow.isSubmitting()}
      value={flow.answer(question().id).custom ?? ""}
      onInput={(event: Event) => flow.write(question().id, (event.currentTarget as HTMLInputElement).value)}
      onKeyDown={(event: KeyboardEvent) => {
        // 229: a key the input method is still using.
        if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
        event.preventDefault();
        flow.next();
      }}
    />
  );
};

/** The questions, one shown at a time: title, step counter, options, own answer. */
const ApprovalCardQuestions = (props: Omit<DivProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const card = useCard();
  const { flow } = card;
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.questions, local.class)} data-slot="approval-card-questions">
      <For each={() => flow.questions()} by={(question: ApprovalQuestion) => question.id}>
        {(question: () => ApprovalQuestion, index: () => number) => (
          <div
            class={SLOTS.fold()}
            data-approval-question={question().id}
            data-open={flow.step() === index() ? "true" : undefined}
            inert={flow.step() !== index()}
          >
            <div class={SLOTS.foldInner()} data-slot="approval-card-question">
              <div class={SLOTS.questionHeader()}>
                <p id={questionId(card, question())} class={SLOTS.questionTitle()} tabIndex={-1} data-approval-focus="">
                  {question().title}
                </p>
                {flow.questions().length > 1 && <span class={SLOTS.step()}>{card.label("step")(index() + 1, flow.questions().length)}</span>}
              </div>
              {question().description !== undefined && (
                <p id={`${questionId(card, question())}-description`} class={SLOTS.questionDescription()}>
                  {question().description}
                </p>
              )}
              {!!question().options?.length && <ApprovalCardOptions question={question()} />}
              {question().allowCustom && <ApprovalCardCustomAnswer question={question()} />}
            </div>
          </div>
        )}
      </For>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Actions
 * -----------------------------------------------------------------------------------------------*/
/** Shown while the last action failed. */
const ApprovalCardError = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const card = useCard();
  const { flow } = card;
  let last: unknown;
  // Holds the text while the line folds away.
  const shown = (): unknown => (last = flow.error() ?? last);
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      data-open={flow.error() === undefined ? undefined : "true"}
      data-slot="approval-card-error"
      inert={flow.error() === undefined}
    >
      <div class={SLOTS.foldInner()}>
        <div class={SLOTS.error()}>
          <Icon icon={CircleAlert} size={16} class={SLOTS.errorIcon()} aria-hidden="true" />
          <div class={SLOTS.errorText()}>{local.children ?? (shown() === undefined ? null : errorText(card, shown()))}</div>
        </div>
      </div>
    </div>
  );
};

/** Row of buttons. Without children: Back and Next for questions, else a button for every handler of the card. */
const ApprovalCardFooter = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { flow, has } = useCard();
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.footer, local.class)} data-slot="approval-card-footer">
      {local.children ??
        (flow.questions().length ? (
          <>
            {flow.questions().length > 1 && <ApprovalCardBackButton />}
            {has.reject && <ApprovalCardRejectButton />}
            <ApprovalCardNextButton />
          </>
        ) : (
          <>
            {has.reject && <ApprovalCardRejectButton />}
            {has.requestChanges && <ApprovalCardRequestChangesButton />}
            {has.approve && <ApprovalCardApproveButton />}
          </>
        ))}
    </div>
  );
};

type ApprovalCardButtonProps = Omit<ButtonRootProps, "onPress" | "isPending" | "children" | "class"> & { children?: Content; class?: string };

const BUTTON_KEYS = ["class", "children", "variant", "isDisabled"] as const;

/** `action`'s promise is open. A status the app holds at `"submitting"` names no action: the main button shows it. */
const isRunning = (flow: Approval, action: ApprovalAction): boolean =>
  flow.isSubmitting() && (flow.action() ?? (flow.questions().length ? "submit" : "approve")) === action;

/** Spinner that makes room for itself while the button is pending. */
const pendingMark = (): JSX.Element => (
  <span class={SLOTS.pending()} aria-hidden="true">
    <SpinnerRoot color="current" size="sm" role="presentation" aria-label={undefined} />
  </span>
);

const ApprovalCardApproveButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_KEYS);
  const card = useCard();
  const { flow } = card;
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.primaryAction, local.class)}
      variant={local.variant ?? (card.tone() === "danger" ? "danger" : "primary")}
      isDisabled={!!local.isDisabled || (flow.isSubmitting() && !isRunning(flow, "approve"))}
      isPending={isRunning(flow, "approve")}
      onPress={() => flow.approve()}
    >
      {pendingMark()}
      {local.children ?? card.approveLabel()}
    </ButtonRoot>
  );
};

const ApprovalCardRejectButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_KEYS);
  const { flow, label } = useCard();
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.startAction, local.class)}
      variant={local.variant ?? "ghost"}
      isDisabled={!!local.isDisabled || (flow.isSubmitting() && !isRunning(flow, "reject"))}
      isPending={isRunning(flow, "reject")}
      onPress={() => flow.reject()}
    >
      {pendingMark()}
      {local.children ?? label("reject")}
    </ButtonRoot>
  );
};

const ApprovalCardRequestChangesButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_KEYS);
  const { flow, label } = useCard();
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      variant={local.variant ?? "secondary"}
      isDisabled={!!local.isDisabled || (flow.isSubmitting() && !isRunning(flow, "request-changes"))}
      isPending={isRunning(flow, "request-changes")}
      onPress={() => flow.requestChanges()}
    >
      {pendingMark()}
      {local.children ?? label("requestChanges")}
    </ButtonRoot>
  );
};

const ApprovalCardBackButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_KEYS);
  const { flow, label } = useCard();
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.startAction, local.class)}
      variant={local.variant ?? "ghost"}
      isDisabled={!!local.isDisabled || flow.isSubmitting() || flow.step() === 0}
      onPress={() => flow.back()}
    >
      {local.children ?? (
        <>
          <Icon icon={ArrowLeft} size={16} class={SLOTS.backIcon()} aria-hidden="true" />
          {label("back")}
        </>
      )}
    </ButtonRoot>
  );
};

/** Next, and Submit on the last question. Disabled until the shown question is answered. */
const ApprovalCardNextButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_KEYS);
  const card = useCard();
  const { flow } = card;
  const isAnswered = (): boolean => {
    const question = flow.question();
    return !!question && flow.isAnswered(question.id);
  };
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.primaryAction, local.class)}
      variant={local.variant ?? "primary"}
      isDisabled={!!local.isDisabled || !isAnswered() || (flow.isSubmitting() && !isRunning(flow, "submit"))}
      isPending={isRunning(flow, "submit")}
      onPress={() => flow.next()}
    >
      {pendingMark()}
      {local.children ?? (flow.isLastStep() ? card.submitLabel() : card.label("next"))}
    </ButtonRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Result
 * -----------------------------------------------------------------------------------------------*/
interface ApprovalCardResultProps extends Omit<DivProps, "children"> {
  /** What was approved, after the status word. Answers are listed by default. */
  detail?: Content;
  /** Replaces the text; a function gets the status. */
  children?: Content | ((status: ApprovalSettledStatus) => Content);
}

/** The one line a settled card folds into. */
const ApprovalCardResult = (props: ApprovalCardResultProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "detail"]);
  const card = useCard();
  const { flow } = card;
  let last: ApprovalSettledStatus = "approved";
  const shown = (): ApprovalSettledStatus => {
    const status = flow.status();
    return isApprovalSettled(status) ? (last = status) : last;
  };
  const detail = (): Content => {
    const answers = approvalAnswerLabels(flow.questions(), flow.answers());
    return answers.length ? answers.join(", ") : local.detail;
  };
  const text = (): Content => {
    const children = local.children;
    if (typeof children === "function" && !isSlot(children)) return (children as (status: ApprovalSettledStatus) => Content)(shown());
    if (children != null) return children as Content;
    return (
      <>
        <span class={SLOTS.resultLabel()}>
          {card.label(STATUS_LABEL[shown()])}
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
          <Icon icon={STATUS_ICON[shown()]} size={16} class={SLOTS.resultIcon()} aria-hidden="true" />
          <div class={SLOTS.resultText()}>{text()}</div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Preset
 * -----------------------------------------------------------------------------------------------*/
interface ApprovalCardProps extends ApprovalCardRootProps {
  /** What the agent asks for. @default "Approval required"; none with `questions` */
  title?: Content;
  /** One line under the title. */
  description?: Content;
  /** Lucide icon in the tile; `null` removes the tile. @default ShieldAlert */
  icon?: IconNode | null;
  /** What is being approved: a command, a diff summary, a table. */
  children?: Content;
  /** Text of the settled card; a function gets the status. @default the status word, then the title or the answers */
  result?: Content | ((status: ApprovalSettledStatus) => Content);
}

const ApprovalCardPreset = (props: ApprovalCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["title", "description", "icon", "children", "result"]);
  const title = (): Content => local.title ?? (props.questions ? undefined : "Approval required");
  return (
    <ApprovalCardRoot {...rest}>
      <ApprovalCardBody>
        {title() != null && (
          <ApprovalCardHeader>
            {local.icon !== null && <ApprovalCardIcon icon={local.icon ?? undefined} />}
            <div class={SLOTS.heading()}>
              <ApprovalCardTitle>{title()}</ApprovalCardTitle>
              {local.description != null && <ApprovalCardDescription>{local.description}</ApprovalCardDescription>}
            </div>
          </ApprovalCardHeader>
        )}
        {local.children != null && <ApprovalCardContent>{local.children}</ApprovalCardContent>}
        {props.questions && <ApprovalCardQuestions />}
        <ApprovalCardError />
        <ApprovalCardFooter />
      </ApprovalCardBody>
      <ApprovalCardResult detail={local.title}>{local.result as Content}</ApprovalCardResult>
      <ApprovalCardDismissButton />
    </ApprovalCardRoot>
  );
};

export {
  ApprovalCardPreset,
  ApprovalCardRoot,
  ApprovalCardBody,
  ApprovalCardHeader,
  ApprovalCardIcon,
  ApprovalCardTitle,
  ApprovalCardDescription,
  ApprovalCardContent,
  ApprovalCardQuestions,
  ApprovalCardError,
  ApprovalCardFooter,
  ApprovalCardApproveButton,
  ApprovalCardRejectButton,
  ApprovalCardRequestChangesButton,
  ApprovalCardBackButton,
  ApprovalCardNextButton,
  ApprovalCardDismissButton,
  ApprovalCardResult,
};
export type {
  ApprovalCardTone,
  ApprovalCardLabels,
  ApprovalCardProps,
  ApprovalCardRootProps,
  ApprovalCardIconProps,
  ApprovalCardButtonProps,
  ApprovalCardResultProps,
  DivProps as ApprovalCardPartProps,
  TextProps as ApprovalCardTextProps,
};
export type {
  ApprovalAction,
  ApprovalAnswer,
  ApprovalAnswers,
  ApprovalOption,
  ApprovalQuestion,
  ApprovalSettledStatus,
  ApprovalStatus,
} from "@rivetjs/cdk/approval";
