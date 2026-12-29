import type { DeliveryDayView } from "@rivetjs/cdk/delivery-picker";
import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { DayContext, useDay, useDelivery } from "./context.ts";

const SLOTS = deliveryPickerVariants();

/** What the function child of `DeliveryPicker.Day` gets. */
export interface DeliveryDayState {
  /** The day as an ISO date, such as `"2026-12-29"`. */
  date: () => string;
  /** The place of the day in the row, from 0. */
  index: () => number;
  /** The short name of the weekday, such as `"Tue"`. */
  weekday: () => string;
  /** The number of the day in its month. */
  number: () => string;
  /** What stands on its column: a price without its sign, the word for free, a dash. */
  price: () => string;
  /** What it would cost, `""` when it costs that. */
  old: () => string;
  /** The full date and the price, as a screen reader says it. */
  label: () => string;
  /** Tells whether somebody can choose this day. */
  isOpen: () => boolean;
  /** Tells whether this is the chosen day. */
  isChosen: () => boolean;
  /** Tells whether something is delivered on it for nothing. */
  isFree: () => boolean;
  /** Chooses this day, for a control of yours. */
  choose: () => void;
  /** Our face of the day, to put something next to it. */
  defaultChildren: () => Content;
}

/** The props of one day in the row. */
export interface DeliveryPickerDayProps extends ElementProps<"label"> {
  /** The day to show, from the function child of `Days`. */
  day: DeliveryDayView;
  /**
   * What is seen of it, in place of ours or with it. Its field, its name for a screen reader and the slide stay. Our number stands at the
   * bottom, because the circle goes there.
   *
   * @default DayPrice, DayWeekday, DayNumber
   */
  children?: PartChildren<DeliveryDayState>;
}

/** What is seen of a day when the app draws nothing itself. */
const DayFace = (): JSX.Element => (
  <>
    <DeliveryPickerDayPrice />
    <DeliveryPickerDayWeekday />
    <DeliveryPickerDayNumber />
  </>
);

/** One day: a radio button of the browser under a face that can be yours. */
export const DeliveryPickerDay = (props: DeliveryPickerDayProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "day", "ref"]);
  const { id, isDisabled, isPlain, picker, view, wake } = useDelivery("DeliveryPicker.Day");
  /** The day as it is now: the place stays, what stands in it may change. */
  const day = (): DeliveryDayView => local.day;
  const first = untrack(day);
  if (local.children !== undefined) isPlain.set(first.date, true);
  return (
    <label
      data-slot="delivery-picker-day"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.day, local.class)}
      data-closed={first.isOpen ? undefined : ""}
      data-delivery-day={wake()}
      data-free={first.isOpen && untrack(() => view().isFree) ? "" : undefined}
    >
      <input
        type="radio"
        aria-label={first.label}
        autoComplete="off"
        defaultChecked={first.isChosen}
        class={SLOTS.radio()}
        data-rk="ArrowLeft ArrowRight"
        disabled={!first.isOpen || untrack(isDisabled)}
        name={`${id}.date`}
        value={first.date}
      />
      <Provider token={DayContext} value={day}>
        {local.children === undefined ? (
          <DayFace />
        ) : (
          renderChildren(local.children, {
            date: () => day().date,
            index: () => view().days.findIndex(({ date }) => date === day().date),
            weekday: () => day().weekday,
            number: () => day().number,
            price: () => day().price,
            old: () => day().old,
            label: () => day().label,
            isOpen: () => day().isOpen,
            isChosen: () => day().isChosen,
            isFree: () => day().isOpen && view().isFree,
            choose: () => picker.chooseDay(untrack(day).date),
            defaultChildren: () => <DayFace />,
          } satisfies DeliveryDayState)
        )}
      </Provider>
    </label>
  );
};

/** The props of the column. The picker writes its prices, so there are no children. */
export interface DeliveryPickerDayPriceProps extends ElementProps<"span"> {}

/** The column with its price, and the pale one behind it with the old price. */
export const DeliveryPickerDayPrice = (props: DeliveryPickerDayPriceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const day = untrack(useDay("DeliveryPicker.DayPrice"));
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.well, local.class)}>
      <span
        class={SLOTS.oldColumn()}
        data-delivery-old-column=""
        style={{ "--old-share": String(day.oldShare) }}
      >
        <s class={SLOTS.price()} data-delivery-old="" data-shown={day.old ? "" : undefined}>
          {day.old}
        </s>
      </span>
      <span class={SLOTS.column()} data-delivery-column="" style={{ "--share": String(day.share) }}>
        <span class={SLOTS.price()} data-delivery-price="">
          {day.price}
        </span>
      </span>
    </span>
  );
};

/** The props of the weekday. The picker writes it, so there are no children. */
export interface DeliveryPickerDayWeekdayProps extends ElementProps<"span"> {}

/** The short name of the weekday, between column and number. */
export const DeliveryPickerDayWeekday = (props: DeliveryPickerDayWeekdayProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const day = untrack(useDay("DeliveryPicker.DayWeekday"));
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.weekday, local.class)}
      data-delivery-weekday=""
    >
      {day.weekday}
    </span>
  );
};

/** The props of the number. The picker writes it, so there are no children. */
export interface DeliveryPickerDayNumberProps extends ElementProps<"span"> {}

/** The number of the day. Has to stand at the bottom, because the circle goes there. */
export const DeliveryPickerDayNumber = (props: DeliveryPickerDayNumberProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const day = untrack(useDay("DeliveryPicker.DayNumber"));
  useDelivery("DeliveryPicker.DayNumber").isPlain.set(day.date, false);
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.date, local.class)}
      data-delivery-number=""
    >
      {day.number}
    </span>
  );
};
