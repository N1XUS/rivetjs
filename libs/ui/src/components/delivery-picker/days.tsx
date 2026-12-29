import type { DeliveryDayView } from "@rivetjs/cdk/delivery-picker";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useDelivery } from "./context.ts";
import { DeliveryPickerDay } from "./day.tsx";
import { indexes } from "./indexes.ts";

const SLOTS = deliveryPickerVariants();
/** More days than this scroll. */
const WEEK = 7;

/** The props of the row of days, to draw each day yourself. */
export interface DeliveryPickerDaysProps extends ElementProps<"div"> {
  /** One day. It has to be a `DeliveryPicker.Day`. @default (day) => <DeliveryPicker.Day day={day()} /> */
  children?: (day: () => DeliveryDayView) => Content;
}

/** The days side by side, and the circle that goes to the chosen one. */
export const DeliveryPickerDays = (props: DeliveryPickerDaysProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "ref", "style"]);
  const { controller, isPlain, reconnect, view, words } = useDelivery("DeliveryPicker.Days");
  /** How many days there are right now. */
  const count = (): number => view().days.length;
  return (
    <div
      role="radiogroup"
      aria-label={words.days}
      data-slot="delivery-picker-days"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        reconnect();
      }}
      class={composeSlotClassName(SLOTS.days, local.class)}
      data-delivery-days=""
      data-scrolls={count() > WEEK ? "" : undefined}
      style={{ "--delivery-days": String(count()), ...((local.style as object | undefined) ?? {}) }}
      onPointerDown={(event) => void (appFirst(local.onPointerDown, event) && controller()?.press(event))}
    >
      <div class={SLOTS.track()}>
        <For each={indexes(count())} by={(i) => i}>
          {(index) => {
            const first = untrack(() => view().days[index()])!;
            /** The day in this place, by the place and not by the date. The last days may go: their rows are asked once more. */
            const day = (): DeliveryDayView => view().days[index()] ?? first;
            return local.children ? local.children(day) : <DeliveryPickerDay day={day()} />;
          }}
        </For>
        <span aria-hidden="true" class={SLOTS.lit()}>
          <span class={SLOTS.litWay()} data-delivery-circle="">
            <span class={SLOTS.circle()}>
              <span class={SLOTS.litDates()} data-delivery-lit="">
                <For each={indexes(count())} by={(i) => i}>
                  {(index) => {
                    const { date, number } = untrack(() => view().days[index()])!;
                    // Asked when it is written: by then the days have said what they show.
                    return <span>{() => (isPlain.get(date) ? "" : number)}</span>;
                  }}
                </For>
              </span>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
};
