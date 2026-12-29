import { Icon } from "@rivetjs/kit/icon";
import type { PromoState } from "@rivetjs/cdk/promo-code";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, TicketPercent } from "lucide";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { PromoCodeEnd } from "./buttons.tsx";
import { usePromoContext } from "./context.ts";
import { PromoCodeNote } from "./note.tsx";

const SLOTS = promoCodeVariants();

/** Props of the block around pill and note. */
export interface PromoCodeFieldProps extends PartProps<"div"> {
  /** What stands in the field, in your order. @default Pill and Note */
  children?: Content;
}

/** Holds the pill with the reason below it. */
export const PromoCodeField = (props: PromoCodeFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="promo-code-field"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.field, local.class)}
    >
      {local.children ?? (
        <>
          <PromoCodePill />
          <PromoCodeNote />
        </>
      )}
    </div>
  );
};

/** Props of the pill, which takes every attribute of a label. */
export interface PromoCodePillProps extends PartProps<"label"> {
  /** `Icon`, `Invite`, `Input` and `End` as direct children: the pill takes its width from them. @default all four */
  children?: Content;
}

/** One surface in every state. A press anywhere on it goes into the field. */
export const PromoCodePill = (props: PromoCodePillProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "onClick",
    "onFocusIn",
    "onFocusOut",
    "onInput",
    "onKeyDown",
    "ref",
  ]);
  const { controller } = usePromoContext("PromoCode.Pill");
  /** Lets the handler of the app go first, then passes the event on to the controller. */
  const handle = (ofApp: unknown, event: Event): void => {
    if (appFirst(ofApp, event)) controller()?.handle(event);
  };
  return (
    <label
      data-slot="promo-code-pill"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.pill, local.class)}
      data-promo-pill=""
      onClick={(event) => handle(local.onClick, event)}
      onFocusIn={(event) => handle(local.onFocusIn, event)}
      onFocusOut={(event) => handle(local.onFocusOut, event)}
      onInput={(event) => handle(local.onInput, event)}
      onKeyDown={(event) => handle(local.onKeyDown, event)}
    >
      <span aria-hidden="true" class={SLOTS.skin()} data-promo-skin="" />
      {local.children ?? (
        <>
          <PromoCodeIcon />
          <PromoCodeInvite />
          <PromoCodeInput />
          <PromoCodeEnd />
        </>
      )}
    </label>
  );
};

/** What a function child of `Icon` can read. */
export interface PromoIconState {
  /** Where the pill stands: idle, editing, checking or accepted. */
  state: () => PromoState;
}

/** Props of the icon at the start of the pill. */
export interface PromoCodeIconProps extends ElementProps<"span"> {
  /** One icon, or a function that picks one by state. @default a ticket that turns into a check */
  children?: Content | ((icon: PromoIconState) => Content);
}

/** Shows a ticket that turns into a check when the code is accepted. */
export const PromoCodeIcon = (props: PromoCodeIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = usePromoContext("PromoCode.Icon");
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.icon, local.class)}>
      {local.children === undefined ? (
        <>
          <Icon icon={TicketPercent} class={SLOTS.tag()} />
          <Icon icon={Check} class={SLOTS.tick()} />
        </>
      ) : (
        renderChildren(local.children, { state })
      )}
    </span>
  );
};

/** Props of the words on the closed pill. */
export interface PromoCodeInviteProps extends PartProps<"span"> {
  /** Words of yours for the closed pill. @default `labels.add` */
  children?: Content;
}

/** The words on the closed pill, which is as wide as they are. */
export const PromoCodeInvite = (props: PromoCodeInviteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = usePromoContext("PromoCode.Invite");
  return (
    <span
      aria-hidden="true"
      data-slot="promo-code-invite"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.invite, local.class)}
    >
      {local.children ?? label("add")}
    </span>
  );
};

/** Attributes of the field that follow the state, so an app cannot set them. */
type OwnedByRoot = "value" | "defaultValue" | "type" | "disabled" | "readOnly" | "hidden";

/** Props of the text field, without those the state decides. */
export interface PromoCodeInputProps extends Omit<ElementProps<"input">, OwnedByRoot> {}

/** The real text field. It is named by `labels.add` until it gets an `id`, `aria-label` or `aria-labelledby`. */
export const PromoCodeInput = (props: PromoCodeInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-describedby", "class", "id", "ref"]);
  const { answer, code, isDisabled, label, maxLength, name, noteId } = usePromoContext("PromoCode.Input");
  const first = untrack(() => ({ code: answer() ? code() : "", status: answer()?.status }));
  const isAccepted = first.status === "accepted";
  const isNamedByApp = local.id !== undefined || "aria-labelledby" in rest;
  return (
    <>
      <span class={SLOTS.text()} data-promo-text="" data-slot="promo-code-text">
        {isAccepted ? first.code : ""}
      </span>
      <input
        type="text"
        aria-describedby={[noteId, local["aria-describedby"]].filter(Boolean).join(" ")}
        aria-label={isNamedByApp ? undefined : label("add")}
        autoCapitalize="characters"
        autoComplete="off"
        data-slot="promo-code-input"
        enterKeyHint="go"
        maxLength={maxLength()}
        name={name()}
        placeholder={label("placeholder")}
        spellCheck={false}
        {...rest}
        ref={local.ref}
        id={local.id}
        aria-invalid={first.status === "refused" ? "true" : undefined}
        class={composeSlotClassName(SLOTS.input, local.class)}
        data-promo-input=""
        data-rk="Enter Escape"
        disabled={isDisabled()}
        hidden={isAccepted}
        value={first.code}
      />
    </>
  );
};
