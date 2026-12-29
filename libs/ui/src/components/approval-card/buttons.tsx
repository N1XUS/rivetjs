import type { Approval, ApprovalAction } from "@rivetjs/cdk/approval";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowLeft } from "lucide";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { useCard } from "./context.ts";
import type { ApprovalCardPartProps, ClassProps } from "./types.ts";

const SLOTS = approvalCardVariants();
const BUTTON_PROPS = ["class", "children", "variant", "isDisabled", "onPress"] as const;

/** Row of buttons. Without children: Back and Next for questions, else a button for every handler of the card. */
export const ApprovalCardFooter = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { flow, has } = useCard("ApprovalCard.Footer");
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

/** Props of a button in the card, those of our Button. `onPress` runs before the action of the button. */
export type ApprovalCardButtonProps = Omit<ButtonRootProps, "isPending" | "children" | "class"> &
  Pick<PartProps<"div">, "class" | "children">;

/** Props of the Approve button, for a card with one yes or several. */
export interface ApprovalCardApproveButtonProps extends ApprovalCardButtonProps {
  /** Goes to `onApprove` and `result`, for a card with more than one yes. */
  detail?: unknown;
}

/** Says yes. Named by `approveLabel` of the card, and red when its tone is `"danger"`. */
export const ApprovalCardApproveButton = (props: ApprovalCardApproveButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [...BUTTON_PROPS, "detail"]);
  const { approveLabel, flow, tone } = useCard("ApprovalCard.ApproveButton");
  /** Tells whether this yes is the one the app works on; without a known action it is the plain one. */
  const isWorking = (): boolean => {
    if (!isRunning(flow, "approve")) return false;
    return flow.action() === null ? local.detail === undefined : flow.actionDetail() === local.detail;
  };
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(local.variant ? SLOTS.action : SLOTS.primaryAction, local.class)}
      variant={local.variant ?? (tone() === "danger" ? "danger" : "primary")}
      isDisabled={!!local.isDisabled || (flow.isSubmitting() && !isWorking())}
      isPending={isWorking()}
      onPress={(event) => {
        local.onPress?.(event);
        flow.approve(local.detail);
      }}
    >
      <PendingMark />
      {local.children ?? approveLabel()}
    </ButtonRoot>
  );
};

/** Says no. Named by `labels.reject`. */
export const ApprovalCardRejectButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_PROPS);
  const { flow, label } = useCard("ApprovalCard.RejectButton");
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.startAction, local.class)}
      variant={local.variant ?? "ghost"}
      isDisabled={!!local.isDisabled || isOtherRunning(flow, "reject")}
      isPending={isRunning(flow, "reject")}
      onPress={(event) => {
        local.onPress?.(event);
        flow.reject();
      }}
    >
      <PendingMark />
      {local.children ?? label("reject")}
    </ButtonRoot>
  );
};

/** Asks for changes before a yes. Named by `labels.requestChanges`. */
export const ApprovalCardRequestChangesButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_PROPS);
  const { flow, label } = useCard("ApprovalCard.RequestChangesButton");
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      variant={local.variant ?? "secondary"}
      isDisabled={!!local.isDisabled || isOtherRunning(flow, "request-changes")}
      isPending={isRunning(flow, "request-changes")}
      onPress={(event) => {
        local.onPress?.(event);
        flow.requestChanges();
      }}
    >
      <PendingMark />
      {local.children ?? label("requestChanges")}
    </ButtonRoot>
  );
};

/** Shows the question before. Named by `labels.back`. */
export const ApprovalCardBackButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_PROPS);
  const { flow, label } = useCard("ApprovalCard.BackButton");
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.startAction, local.class)}
      variant={local.variant ?? "ghost"}
      isDisabled={!!local.isDisabled || flow.isSubmitting() || flow.step() === 0}
      onPress={(event) => {
        local.onPress?.(event);
        flow.back();
      }}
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
export const ApprovalCardNextButton = (props: ApprovalCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, BUTTON_PROPS);
  const { flow, label, submitLabel } = useCard("ApprovalCard.NextButton");
  /** Tells whether the shown question has an answer that counts. */
  const isAnswered = (): boolean => {
    const question = flow.question();
    return !!question && flow.isAnswered(question.id);
  };
  return (
    <ButtonRoot
      {...rest}
      class={composeSlotClassName(SLOTS.primaryAction, local.class)}
      variant={local.variant ?? "primary"}
      isDisabled={!!local.isDisabled || !isAnswered() || isOtherRunning(flow, "submit")}
      isPending={isRunning(flow, "submit")}
      onPress={(event) => {
        local.onPress?.(event);
        flow.next();
      }}
    >
      <PendingMark />
      {local.children ?? (flow.isLastStep() ? submitLabel() : label("next"))}
    </ButtonRoot>
  );
};

/** Takes the answer back. Shown on the settled card, and only with `onUndo`. */
export const ApprovalCardUndoButton = (props: ApprovalCardButtonProps): JSX.Element | null => {
  const [local, rest] = splitLive(props, BUTTON_PROPS);
  const { flow, has, label } = useCard("ApprovalCard.UndoButton");
  if (!has.undo) return null;
  return (
    <span class={SLOTS.undo()} data-open={flow.isSettled() ? "true" : undefined} inert={!flow.isSettled()}>
      <ButtonRoot
        size="sm"
        {...rest}
        class={local.class}
        variant={local.variant ?? "ghost"}
        isDisabled={!!local.isDisabled}
        onPress={(event) => {
          local.onPress?.(event);
          flow.undo();
        }}
      >
        {local.children ?? label("undo")}
      </ButtonRoot>
    </span>
  );
};

/** Props of the close button, those of our CloseButton. The card decides what a press does. */
type ApprovalCardDismissButtonProps = Omit<CloseButtonRootProps, "onPress" | "class"> & ClassProps;

/** Close button in the corner. Renders nothing without `onDismiss`. */
export const ApprovalCardDismissButton = (props: ApprovalCardDismissButtonProps): JSX.Element | null => {
  const [local, rest] = splitLive(props, ["class", "isDisabled"]);
  const { dismiss, flow, label } = useCard("ApprovalCard.DismissButton");
  if (!dismiss) return null;
  return (
    <CloseButtonRoot
      aria-label={label("dismiss")}
      {...rest}
      class={composeSlotClassName(SLOTS.dismiss, local.class)}
      isDisabled={!!local.isDisabled || flow.isSubmitting()}
      onPress={() => dismiss()}
    />
  );
};

/** Spinner that makes room for itself while the button around is pending. */
const PendingMark = (): JSX.Element => (
  <span class={SLOTS.pending()} aria-hidden="true">
    <SpinnerRoot color="current" size="sm" role="presentation" aria-label={undefined} />
  </span>
);

/** Tells whether the app works on this action. A status it holds at `"submitting"` names none: the main button shows it. */
const isRunning = (flow: Approval, action: ApprovalAction): boolean => {
  const main = flow.questions().length ? "submit" : "approve";
  return flow.isSubmitting() && (flow.action() ?? main) === action;
};

/** Tells whether the app works on another action, which locks this one. */
const isOtherRunning = (flow: Approval, action: ApprovalAction): boolean =>
  flow.isSubmitting() && !isRunning(flow, action);
