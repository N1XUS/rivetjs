import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useLayoutPart } from "./context.ts";
import type { DivProps } from "./props.ts";

const SLOTS = amountInputVariants();

/** Props of the space for the number. */
export interface AmountInputValueProps extends DivProps {
  /** Over the number. Something of yours that can be pressed needs `position: relative`. @default Field */
  children?: Content;
}

/** The number, and the field under it. It takes the room that is left. */
export const AmountInputValue = (props: AmountInputValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { first } = useLayoutPart("AmountInput.Value");
  return (
    <div
      data-slot="amount-input-value"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-amount-value=""
    >
      <span aria-hidden="true" class={SLOTS.fit()} data-amount-fit="">
        <span class={SLOTS.number()} data-amount-text="" data-slot="amount-input-number">
          {first.shown}
        </span>
      </span>
      {local.children ?? <AmountInputField />}
    </div>
  );
};

/** Attributes of the field that belong to the root, so an app cannot set them. */
type OwnedByRoot = "value" | "defaultValue" | "type" | "disabled" | "readOnly";

/** Props of the text field, without those the root decides. */
export interface AmountInputFieldProps extends Omit<
  JSX.IntrinsicElements["input"],
  "class" | "children" | OwnedByRoot
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * The real text field: `id` for a label of yours, `autoFocus`, `required`. Its name is `labels.amount` until it has an `id`,
 * `aria-label` or `aria-labelledby`: then it is the one you give.
 */
export const AmountInputField = (props: AmountInputFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-describedby", "class", "id", "onInput", "onKeyDown", "ref"]);
  const { canSend, controller, first, hasKeypad, isDisabled, label, name, noteId } =
    useLayoutPart("AmountInput.Field");
  /** Sends on Enter, or closes the result that is open. */
  const onEnter = (event: Event): void => {
    // Never sends the form around it.
    event.preventDefault();
    const input = controller();
    if (input?.state === "sent") input.close();
    else input?.send();
  };
  return (
    <input
      type="text"
      aria-describedby={[noteId, local["aria-describedby"]].filter(Boolean).join(" ")}
      aria-label={local.id !== undefined || "aria-labelledby" in rest ? undefined : label("amount")}
      autoComplete="off"
      data-slot="amount-input-field"
      enterKeyHint={canSend() ? "send" : "done"}
      inputMode={untrack(hasKeypad) ? "none" : "decimal"}
      name={name()}
      {...rest}
      ref={local.ref}
      id={local.id}
      aria-invalid={first.isOver ? "true" : "false"}
      class={composeSlotClassName(SLOTS.field, local.class)}
      data-amount-field=""
      data-rk="Enter"
      disabled={isDisabled()}
      value={first.typed}
      onInput={(event) => {
        if (appFirst(local.onInput, event)) controller()?.input();
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event) && event.key === "Enter" && canSend()) onEnter(event);
      }}
    />
  );
};
