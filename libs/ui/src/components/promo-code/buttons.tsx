import { Button } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowRight, X } from "lucide";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { usePromoContext } from "./context.ts";
import type { ButtonProps } from "./props.ts";

const SLOTS = promoCodeVariants();

/** Props of the place for the buttons at the end. */
export interface PromoCodeEndProps extends PartProps<"span"> {
  /** They share one place, and the state shows one of them. @default Apply and Remove */
  children?: Content;
}

/** Holds the buttons at the end of the pill and travels with it. */
export const PromoCodeEnd = (props: PromoCodeEndProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.end, local.class)} data-promo-end="">
      {local.children ?? (
        <>
          <PromoCodeApply />
          <PromoCodeRemove />
        </>
      )}
    </span>
  );
};

/* The cdk Button keeps its press to itself, so each button passes it on to the controller. */

/** Props of the button that asks about the code. */
export interface PromoCodeApplyProps extends ButtonProps {
  /**
   * The field leaves as much room as this needs. When the server draws a long code, set `--promo-code-end` on the pill yourself.
   * @default an arrow
   */
  children?: Content;
}

/** Asks about what is in the field. Named by `labels.apply`. */
export const PromoCodeApply = (props: PromoCodeApplyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onClick"]);
  const { controller, isDisabled, label, state } = usePromoContext("PromoCode.Apply");
  const isAway = untrack(() => state() === "idle" || state() === "accepted");
  const isOwn = local.children !== undefined;
  return (
    <Button
      preventFocusOnPress
      aria-label={label("apply")}
      data-slot="promo-code-apply"
      {...rest}
      class={composeSlotClassName(SLOTS.apply, local.class)}
      data-own={isOwn ? "" : undefined}
      data-promo-apply=""
      isDisabled={isDisabled() || (local.isDisabled as boolean | undefined)}
      inert={isAway}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.handle(event);
      }}
    >
      {isOwn ? (
        <span class={SLOTS.word()}>{local.children}</span>
      ) : (
        <Icon icon={ArrowRight} class={SLOTS.arrow()} />
      )}
      <span class={SLOTS.circle()} />
    </Button>
  );
};

/** Props of the button that takes the code away. */
export interface PromoCodeRemoveProps extends ButtonProps {
  /** An icon or a word of yours. @default a cross */
  children?: Content;
}

/** Takes the accepted code away. Named by `labels.remove`. */
export const PromoCodeRemove = (props: PromoCodeRemoveProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onClick"]);
  const { controller, isDisabled, label, state } = usePromoContext("PromoCode.Remove");
  const isAway = untrack(() => state() !== "accepted");
  return (
    <Button
      preventFocusOnPress
      aria-label={label("remove")}
      data-slot="promo-code-remove"
      {...rest}
      class={composeSlotClassName(SLOTS.remove, local.class)}
      data-own={local.children !== undefined ? "" : undefined}
      data-promo-remove=""
      isDisabled={isDisabled() || (local.isDisabled as boolean | undefined)}
      inert={isAway}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.handle(event);
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </Button>
  );
};
