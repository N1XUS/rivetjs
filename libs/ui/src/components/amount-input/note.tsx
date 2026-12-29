import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { untrack } from "@rivetjs/reactivity";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useLayoutPart } from "./context.ts";
import type { DivProps } from "./props.ts";

const SLOTS = amountInputVariants();

/** What a function child of `Note` can read and do. */
export interface AmountNoteState {
  /** What is left, formatted; `undefined` when you gave no balance. */
  balance: () => string | undefined;
  /** The words when it is more than that, else empty. */
  over: () => string;
  /** The words after `onSend` failed, else empty. */
  error: () => string;
  /** Takes the whole balance, for a button of yours. */
  takeAll: () => void;
  /** The balance, or what is wrong, as we draw it. */
  defaultChildren: () => Content;
}

/** Props of the line under the number. */
export interface AmountInputNoteProps extends DivProps {
  /** Under the number: a second currency, a fee. A function gets the state. @default the balance, or what is wrong */
  children?: Content | ((state: AmountNoteState) => Content);
}

/** The line under the number, which is away while the amount is on its way. */
export const AmountInputNote = (props: AmountInputNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { balance, balanceText, error, isDisabled, label, noteId, overText, take } =
    useLayoutPart("AmountInput.Note");
  /** Takes all there is, when the app gave a balance. */
  const takeAll = (): void => {
    const all = untrack(balance);
    if (all !== undefined) take(all);
  };
  /** Draws what is wrong, or else the balance as a button. */
  const ours = (): Content => {
    if (error())
      return (
        <span class={SLOTS.reason()} data-slot="amount-input-error">
          {error()}
        </span>
      );
    if (overText())
      return (
        <span class={SLOTS.reason()} data-slot="amount-input-over">
          {overText()}
        </span>
      );
    if (balanceText() === undefined) return null;
    return (
      <button
        type="button"
        class={SLOTS.balance()}
        data-slot="amount-input-balance"
        disabled={isDisabled()}
        onClick={takeAll}
      >
        {label("balance")} <span class={SLOTS.money()}>{balanceText()}</span>
        <span class={SLOTS.hidden()}>, {label("useAll")}</span>
      </button>
    );
  };
  const state: AmountNoteState = {
    balance: balanceText,
    over: overText,
    error,
    takeAll,
    defaultChildren: () => <>{ours()}</>,
  };
  return (
    <div
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.under, local.class)}
      data-amount-note=""
      id={noteId}
    >
      {local.children === undefined ? ours() : renderChildren(local.children, state)}
    </div>
  );
};

/** Props of the place for something of yours between the parts. */
export interface AmountInputAsideProps extends DivProps {
  /** Presets, a message, or whatever belongs to the amount. */
  children?: Content;
}

/** Something of yours between the parts, presets or a message: it fades and cannot be used while the amount is on its way. */
export const AmountInputAside = (props: AmountInputAsideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="amount-input-aside"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.aside, local.class)}
      data-amount-aside=""
    >
      {local.children}
    </div>
  );
};
