import type { DeliveryValue, DeliveryView } from "@rivetjs/cdk/delivery-picker";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { DeliveryPickerContext } from "./context.ts";
import type { DeliveryPickerContextValue } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { createControls } from "./controls.ts";
import { DeliveryPickerDays } from "./days.tsx";
import { DeliveryPickerGoal } from "./goal.tsx";
import { createWords } from "./labels.ts";
import { DeliveryPickerOptions } from "./options.tsx";
import { createFrameWatch, createPickerDriver } from "./picker-driver.ts";
import { DeliveryPickerSummary } from "./summary.tsx";
import { createViewState, firstPlaces } from "./view-state.ts";
import type { PlanProps } from "./view-state.ts";
import { DeliveryPickerWays } from "./ways.tsx";

const SLOTS = deliveryPickerVariants();

/** What an app passes to `DeliveryPicker` to describe its deliveries and hear about the choice. */
export interface DeliveryPickerRootProps extends Omit<ElementProps<"div">, "onChange">, PlanProps {
  /** With every day a finger passes, too. `price` is what the delivery costs then, in the smallest unit, with everything on top. */
  onChange?: (value: DeliveryValue, price: number) => void;
  /** The finger has let go, or something was pressed: the moment to ask a server. */
  onChangeEnd?: (value: DeliveryValue, price: number) => void;
  /** Start of the names in a form: `name.way`, `name.date`, `name.option`. */
  name?: string;
  /** Keeps people from choosing. A value of yours still shows. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand that come with a choice. */
  isSilent?: boolean;
  /** The parts, in a layout of yours. @default all parts, the goal, the ways and the options only when there is something to show */
  children?: Content;
}

/** Holds the choice and connects the parts inside to the behaviour. */
export const DeliveryPickerRoot = (props: DeliveryPickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "currency",
    "defaultValue",
    "formatDay",
    "goal",
    "isDisabled",
    "isFree",
    "isSilent",
    "labels",
    "locale",
    "name",
    "onChange",
    "onChangeEnd",
    "onKeyDown",
    "ref",
    "spent",
    "style",
    "value",
    "ways",
  ]);
  const root = createRef<HTMLDivElement>();
  const id = resumedId();
  const words = createWords(local);
  const state = createViewState({ props: local, nearestLocale: useLocale().locale, words });
  /** Changes before the picker writes for the first time, so that rows of a resumed page are ours by then. */
  const isBegun = signal(false);
  /** Everything the page shows, for the parts to read. */
  const view = (): DeliveryView => {
    isBegun();
    return state.view();
  };
  const options = createControllerOptions({ props: local, state, words });
  const { controller, end, reconnect } = createPickerDriver(root, options, () => isBegun.set(true));

  /** Everything besides the choice that is drawn or said. */
  const frame = (): unknown[] => [...Object.values(state.plan()), local.isDisabled, local.labels];
  const showFrame = createFrameWatch(frame, controller);
  clientEffect(showFrame, { when: "interaction" });
  /** Shows a choice that the app has made. */
  const showValue = (): void => {
    const next = state.value();
    controller()?.show(next);
  };
  clientEffect(showValue, { when: "interaction" });
  onCleanup(end);

  const context: DeliveryPickerContextValue = {
    picker: createControls(view, controller),
    controller,
    reconnect,
    words,
    view,
    isPlain: new Map(),
    wake() {
      isBegun();
      return "";
    },
    id: untrack(() => local.name) ?? id,
    ways: () => local.ways,
    isDisabled: () => local.isDisabled,
  };
  const first = untrack(view);
  const places = firstPlaces(first);
  return (
    <div
      data-slot="delivery-picker"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-delivery-picker=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-even={first.isEven ? "" : undefined}
      data-free={first.isFree ? "" : undefined}
      data-no-option={places.hasOption ? undefined : ""}
      data-none={places.hasDay ? undefined : ""}
      style={{ ...keptStyle(root(), places.style), ...((local.style as object | undefined) ?? {}) }}
      onChange={(event) => controller()?.handle(event)}
      onKeyDown={(event) => void (appFirst(local.onKeyDown, event) && controller()?.handle(event))}
    >
      <Provider token={DeliveryPickerContext} value={context}>
        {local.children ?? (
          <>
            {local.goal === undefined ? null : <DeliveryPickerGoal />}
            {local.ways.length > 1 ? <DeliveryPickerWays /> : null}
            <DeliveryPickerDays />
            {view().options.length > 0 ? <DeliveryPickerOptions /> : null}
            <DeliveryPickerSummary />
          </>
        )}
      </Provider>
      {local.name ? (
        <input
          type="hidden"
          data-delivery-value=""
          name={`${local.name}.way`}
          value={first.value?.way ?? ""}
        />
      ) : null}
      <div role="status" class={SLOTS.status()} data-delivery-status="" data-slot="delivery-picker-status" />
    </div>
  );
};
