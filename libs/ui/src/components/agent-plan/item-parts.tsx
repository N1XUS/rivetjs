import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { RotateCcw } from "lucide";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { CountLine } from "../../utils/count-line.tsx";
import { ButtonRoot } from "../button/button.tsx";
import { usePlan } from "./context.ts";

const SLOTS = agentPlanVariants();

/** Props of the line under a title. */
interface ItemDetailProps {
  /** What the line says; it folds away without one. */
  detail: Content;
}

/** The line under a title. Text changes word by word, and its digits roll in their place. */
export const ItemDetail = (props: ItemDetailProps): JSX.Element => {
  let last: Content;
  /** Keeps the text while the line folds away. */
  const shown = (): Content => (last = props.detail ?? last) ?? "";
  return (
    <div
      class={SLOTS.fold()}
      data-open={props.detail == null ? undefined : "true"}
      inert={props.detail == null}
    >
      <div class={SLOTS.foldInner()}>
        <div class={SLOTS.detail()}>
          {typeof shown() === "string" ? <CountLine words={shown() as string} /> : shown()}
        </div>
      </div>
    </div>
  );
};

/** Props of the button that runs a failed step again. */
interface ItemRetryProps {
  /** Whether the button is unfolded: only a failed step needs it. */
  isShown: boolean;
  /** Runs the step again, after the focus has moved on. */
  onRetry: () => void;
}

/** Runs a failed step again. The button leaves with the new status, so the focus goes to the step. */
export const ItemRetry = (props: ItemRetryProps): JSX.Element => {
  const plan = usePlan("AgentPlan.Item");
  return (
    <div class={SLOTS.retry()} data-open={props.isShown ? "true" : undefined} inert={!props.isShown}>
      <ButtonRoot
        size="sm"
        variant="tertiary"
        onPress={(event) => {
          const item = (event.target as Element).closest<HTMLElement>("[data-agent-plan-item]");
          item?.focus({ preventScroll: true });
          props.onRetry();
        }}
      >
        <Icon icon={RotateCcw} size={16} aria-hidden="true" />
        {plan.label("retry")}
      </ButtonRoot>
    </div>
  );
};
