import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Copy, RotateCw, X } from "lucide";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { PaymentCardField } from "./card-props.ts";
import { useCard } from "./context.ts";
import type { PaymentCardState } from "./context.ts";
import { createDetailView } from "./detail-view.ts";
import type { DetailView } from "./detail-view.ts";

const SLOTS = paymentCardVariants();

/** The props of something to copy. Give a `field`, or a `name` and a `value`. */
export interface PaymentCardDetailProps extends Omit<ElementProps<"button">, "name" | "value"> {
  /** One of the four the card knows. */
  field?: PaymentCardField;
  /** One of yours, an IBAN: its name, and the `value` it copies. */
  name?: string;
  /** What a detail of yours shows and copies. */
  value?: string;
  /** In place of the value. The number and the code are in `usePaymentCard().details()`. */
  children?: PartChildren<PaymentCardState>;
}

/** Something to copy, on the back. A press copies it and says so. */
export const PaymentCardDetail = (props: PaymentCardDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "field",
    "name",
    "onClick",
    "ref",
    "value",
  ]);
  const context = useCard("PaymentCard.Detail");
  const view = createDetailView(local, context);
  const field = untrack(() => local.field);
  /** Copies the detail, or asks for the number again. */
  const press = (event: Event): void => {
    const [name, value] = untrack(() => [view.name(), view.value()]);
    const button = event.currentTarget as HTMLElement;
    context.press({ button, key: view.key, name, value: field ? undefined : value });
  };
  return (
    <button
      type="button"
      aria-label={view.label()}
      data-slot={field ? `payment-card-${field}` : "payment-card-detail"}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.detail, local.class)}
      data-card-detail={view.key}
      data-copy={context.statusOf(view.key)}
      disabled={view.isOff() || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) press(event);
      }}
    >
      {field === "number" ? (
        <DetailNumber view={view} own={local.children} />
      ) : (
        <DetailWords view={view} own={local.children} isCode={field === "code"} />
      )}
    </button>
  );
};

/** What the inside of a detail gets from its button. */
interface DetailInsideProps {
  /** What the detail shows right now. */
  view: DetailView;
  /** What the app draws in place of the value. */
  own?: PartChildren<PaymentCardState>;
}

/** The long number: no name over it, and a sign that a press asks again. */
const DetailNumber = (props: DetailInsideProps): JSX.Element => {
  const { card } = useCard("PaymentCard.Detail");
  return (
    <>
      {props.own === undefined ? (
        <span class={SLOTS.number()} data-card-digits="">
          {props.view.first()}
        </span>
      ) : (
        <span class={SLOTS.number()}>{renderChildren(props.own, card)}</span>
      )}
      <CopyMarks />
      <span aria-hidden="true" class={SLOTS.retryIcon()}>
        <Icon icon={RotateCw} />
      </span>
    </>
  );
};

/** The props of a short detail. */
interface DetailWordsProps extends DetailInsideProps {
  /** Whether it is the code from the back. */
  isCode: boolean;
}

/** A short detail: its name, and the value under it. */
const DetailWords = (props: DetailWordsProps): JSX.Element => {
  const { card } = useCard("PaymentCard.Detail");
  const isOurCode = props.isCode && props.own === undefined;
  return (
    <>
      <span class={SLOTS.detailName()}>
        {props.view.name()}
        <CopyMarks />
      </span>
      {isOurCode ? (
        <span class={SLOTS.detailText()} data-card-code="">
          {props.view.first()}
        </span>
      ) : (
        <span class={SLOTS.detailText()}>
          {props.own === undefined ? props.view.value() : renderChildren(props.own, card)}
        </span>
      )}
    </>
  );
};

/** The icons that say what a press does and how it went. CSS shows one of them. */
const CopyMarks = (): JSX.Element => (
  <span aria-hidden="true" class={SLOTS.detailIcon()}>
    <Icon icon={Copy} />
    <Icon icon={Check} />
    <Icon icon={X} />
  </span>
);
