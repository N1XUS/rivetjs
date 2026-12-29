import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { useBar } from "./context.ts";
import type { SlideToConfirmSlide } from "./context.ts";

const SLOTS = slideToConfirmVariants();

/** Props of the answer in the bar. */
export interface SlideToConfirmResultProps extends ElementProps<"div"> {
  /** What stands beside the check. @default `labels.done` */
  children?: PartChildren<SlideToConfirmSlide>;
}

/** The spinner while it waits, then the check and the answer. */
export const SlideToConfirmResult = (props: SlideToConfirmResultProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { doneIcon, slide, text, waitingIcon } = useBar("SlideToConfirm.Result");
  return (
    <div aria-hidden="true" class={SLOTS.end()} data-slot="slide-to-confirm-end">
      {waitingIcon() === undefined ? (
        <SpinnerRoot class={SLOTS.spinner()} color="current" aria-label={undefined} role="presentation" />
      ) : (
        <span class={SLOTS.spinner()}>{waitingIcon() as Content}</span>
      )}
      <div
        data-slot="slide-to-confirm-result"
        {...rest}
        class={composeSlotClassName(SLOTS.result, local.class)}
        data-slide-result=""
      >
        {doneIcon() === undefined ? (
          <Icon icon={Check} class={SLOTS.check()} />
        ) : (
          doneIcon() !== null && <span class={SLOTS.doneIcon()}>{doneIcon() as Content}</span>
        )}
        <span class={SLOTS.resultLabel()} data-slide-result-label="">
          {local.children === undefined ? text("done") : renderChildren(local.children, slide)}
        </span>
      </div>
    </div>
  );
};
