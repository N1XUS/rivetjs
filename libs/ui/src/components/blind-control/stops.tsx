import { tick } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useBlind } from "./context.ts";
import type { BlindControlState, BlindControlStopState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `BlindControl.Stops`, the row of buttons. */
export interface BlindControlStopsProps extends ElementProps<"div"> {
  /** `Stop`s, and buttons of yours. @default a Stop for each of `stops` */
  children?: PartChildren<BlindControlState>;
}

/** The buttons below the window, one for each place. */
export const BlindControlStops = (props: BlindControlStopsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { blind, stops } = useBlind("BlindControl.Stops");
  return (
    <div data-slot="blind-control-stops" {...rest} class={composeSlotClassName(SLOTS.stops, local.class)}>
      {local.children === undefined ? (
        <For each={stops()} by={(stop) => stop.value}>
          {(stop) => <BlindControlStop value={stop().value} />}
        </For>
      ) : (
        renderChildren(local.children, blind)
      )}
    </div>
  );
};

/** Props of `BlindControl.Stop`, one button of the row. */
export interface BlindControlStopProps extends Omit<ElementProps<"button">, "value"> {
  /** Where it sends the blind: 0 closed, 1 open. */
  value: number;
  /** What stands on the button. @default its name in `stops`, or the place in words */
  children?: PartChildren<BlindControlStopState>;
}

/** A button that sends the blind somewhere. */
export const BlindControlStop = (props: BlindControlStopProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "value"]);
  const { blind, isDisabled, place, stops } = useBlind("BlindControl.Stop");
  const state: BlindControlStopState = {
    value: () => local.value,
    isSelected: () => Math.abs(blind.wanted() - local.value) < 0.01,
    choose() {
      if (untrack(isDisabled)) return;
      tick(8);
      blind.set(untrack(() => local.value));
    },
    defaultChildren: () => (
      <>{stops().find(({ value }) => value === local.value)?.name ?? place(local.value)}</>
    ),
  };
  return (
    <button
      type="button"
      data-slot="blind-control-stop"
      {...rest}
      aria-pressed={state.isSelected() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.stop, local.class)}
      disabled={isDisabled() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.choose();
      }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </button>
  );
};
