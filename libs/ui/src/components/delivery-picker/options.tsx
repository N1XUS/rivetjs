import { optionColumns } from "@rivetjs/cdk/delivery-picker";
import type { DeliveryOptionView } from "@rivetjs/cdk/delivery-picker";
import { untrack } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { OptionContext, useDelivery, useOption } from "./context.ts";
import { indexes } from "./indexes.ts";

const SLOTS = deliveryPickerVariants();

/** Stands in a place the chosen way does not use. It is not seen. */
const NOBODY: DeliveryOptionView = { id: "", label: "", detail: "", isFull: false, isChosen: false };

/** The props of the times or places, to draw each one yourself. */
export interface DeliveryPickerOptionsProps extends ElementProps<"div"> {
  /** One option. It has to be a `DeliveryPicker.Option`. @default (option) => <DeliveryPicker.Option option={option()} /> */
  children?: (option: () => DeliveryOptionView) => Content;
}

/** The times or places in rows, and the ring that goes to the chosen one. */
export const DeliveryPickerOptions = (props: DeliveryPickerOptionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { view, words } = useDelivery("DeliveryPicker.Options");
  /** How many places there are: as many as the way with the most options needs. */
  const count = (): number => view().options.length;
  return (
    <div
      role="radiogroup"
      aria-label={words.options}
      data-slot="delivery-picker-options"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.options, local.class)}
      data-delivery-options=""
      style={{
        "--delivery-columns": String(optionColumns(count())),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <For each={indexes(count())} by={(i) => i}>
        {(index) => {
          /** What stands in this place for the chosen way. */
          const option = (): DeliveryOptionView => view().options[index()] ?? NOBODY;
          return local.children ? local.children(option) : <DeliveryPickerOption option={option()} />;
        }}
      </For>
      <span aria-hidden="true" class={SLOTS.mark()} data-delivery-mark="" />
    </div>
  );
};

/** What the function child of `DeliveryPicker.Option` gets. */
export interface DeliveryOptionState {
  /** The `id` of the option in the plan. */
  id: () => string;
  /** The place of the option in its way, from 0. */
  index: () => number;
  /** The time or the place, in the words of the app. */
  label: () => string;
  /** The line under it: a detail, what it costs on top, or that it is taken. */
  detail: () => string;
  /** Tells whether nobody can take it on the chosen day. */
  isFull: () => boolean;
  /** Tells whether this is the chosen option. */
  isChosen: () => boolean;
  /** Chooses this option, for a control of yours. */
  choose: () => void;
  /** Our two lines, to put something next to them. */
  defaultChildren: () => Content;
}

/** The props of one time or place. */
export interface DeliveryPickerOptionProps extends ElementProps<"label"> {
  /** From the function child of `Options`. Without an `id` the chosen way has no such option, and the place is not seen. */
  option: DeliveryOptionView;
  /**
   * What is seen of it. Its field stays, and what is written here is its name for a screen reader. A button or a link in it keeps its press.
   *
   * @default OptionName and OptionDetail
   */
  children?: PartChildren<DeliveryOptionState>;
}

/** What is seen of an option when the app draws nothing itself. */
const OptionFace = (): JSX.Element => (
  <>
    <DeliveryPickerOptionName />
    <DeliveryPickerOptionDetail />
  </>
);

/** One time or place: a radio button of the browser under a face that can be yours. */
export const DeliveryPickerOption = (props: DeliveryPickerOptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "option", "ref"]);
  const { id, isDisabled, picker, view, wake } = useDelivery("DeliveryPicker.Option");
  /** The option as it is now: the place stays, what stands in it changes with the way. */
  const option = (): DeliveryOptionView => local.option;
  const first = untrack(option);
  return (
    <label
      data-slot="delivery-picker-option"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.option, local.class)}
      data-delivery-option={wake()}
      data-full={first.isFull ? "" : undefined}
      data-none={first.id ? undefined : ""}
    >
      <input
        type="radio"
        autoComplete="off"
        defaultChecked={first.isChosen}
        class={SLOTS.radio()}
        data-rk="ArrowLeft ArrowRight"
        disabled={!first.id || first.isFull || untrack(isDisabled)}
        name={`${id}.option`}
        value={first.id}
      />
      <Provider token={OptionContext} value={option}>
        {local.children === undefined ? (
          <OptionFace />
        ) : (
          renderChildren(local.children, {
            id: () => option().id,
            index: () => view().options.findIndex((each) => each?.id === option().id),
            label: () => option().label,
            detail: () => option().detail,
            isFull: () => option().isFull,
            isChosen: () => option().isChosen,
            choose: () => picker.chooseOption(untrack(option).id),
            defaultChildren: () => <OptionFace />,
          } satisfies DeliveryOptionState)
        )}
      </Provider>
    </label>
  );
};

/** The props of the first line. The picker writes it, so there are no children. */
export interface DeliveryPickerOptionNameProps extends ElementProps<"span"> {}

/** The time or the place, as the first line of an option. */
export const DeliveryPickerOptionName = (props: DeliveryPickerOptionNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const option = untrack(useOption("DeliveryPicker.OptionName"));
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.name, local.class)}
      data-delivery-name=""
    >
      {option.label}
    </span>
  );
};

/** The props of the second line. The picker writes it, so there are no children. */
export interface DeliveryPickerOptionDetailProps extends ElementProps<"span"> {}

/** A detail, what the option costs on top, or that it is taken. */
export const DeliveryPickerOptionDetail = (props: DeliveryPickerOptionDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const option = untrack(useOption("DeliveryPicker.OptionDetail"));
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.detail, local.class)}
      data-delivery-detail=""
    >
      {option.detail}
    </span>
  );
};
