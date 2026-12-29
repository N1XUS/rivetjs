import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useEnergy } from "./context.ts";
import type { EnergyFlowState } from "./context.ts";

const SLOTS = energyFlowVariants();

/** Props of `EnergyFlow.Head`, the row of words. */
export interface EnergyFlowHeadProps extends ElementProps<"div"> {
  /** What stands in the row. @default Time, Text and NowButton */
  children?: PartChildren<EnergyFlowState>;
}

/** The moment in words: time, sentence, and the way back. */
export const EnergyFlowHead = (props: EnergyFlowHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { flow } = useEnergy("EnergyFlow.Head");
  return (
    <div data-slot="energy-flow-head" {...rest} class={composeSlotClassName(SLOTS.head, local.class)}>
      {local.children === undefined ? (
        <>
          <EnergyFlowTime />
          <EnergyFlowText />
          <EnergyFlowNowButton />
        </>
      ) : (
        renderChildren(local.children, flow)
      )}
    </div>
  );
};

/** Props of `EnergyFlow.Time` and `EnergyFlow.Text`. */
export interface EnergyFlowPieceProps extends ElementProps<"span"> {
  /** What stands in its place. @default the time, or the sentence */
  children?: PartChildren<EnergyFlowState>;
}

/** The time, in a box as wide as the longest one. */
export const EnergyFlowTime = (props: EnergyFlowPieceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "style"]);
  const { flow, longest } = useEnergy("EnergyFlow.Time");
  return (
    <span>
      <span
        data-slot="energy-flow-time"
        {...rest}
        class={composeSlotClassName(SLOTS.time, local.class)}
        data-energy-time={local.children === undefined ? "" : undefined}
        style={{ ...styleOf(local.style), "--energy-flow-time": longest() }}
      >
        {local.children === undefined ? untrack(flow.time) : renderChildren(local.children, flow)}
      </span>
    </span>
  );
};

/** The sentence for the moment. */
export const EnergyFlowText = (props: EnergyFlowPieceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { flow } = useEnergy("EnergyFlow.Text");
  /** Whether the sentence is ours, and not content of the app. */
  const isOurs = (): boolean => local.children === undefined;
  return (
    <span
      data-slot="energy-flow-text"
      {...rest}
      class={composeSlotClassName(SLOTS.text, local.class)}
      data-energy-text={isOurs() ? "" : undefined}
      data-text={isOurs() ? untrack(flow.text) : undefined}
    >
      {isOurs() ? untrack(flow.text) : renderChildren(local.children, flow)}
    </span>
  );
};

/** What a function in `NowButton` gets to draw it. */
export interface EnergyFlowNowState {
  /** Whether now is seen, so that the button is away. */
  isNow: () => boolean;
  /** Does what a press on it does. */
  goNow: () => void;
  /** The word on it, "Now", as we draw it. */
  defaultChildren: () => Content;
}

/** Props of `EnergyFlow.NowButton`, the way back to now. */
export interface EnergyFlowNowButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default "Now" */
  children?: PartChildren<EnergyFlowNowState>;
}

/** Back to now. Seen while another moment is. */
export const EnergyFlowNowButton = (props: EnergyFlowNowButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { attach, flow, label } = useEnergy("EnergyFlow.NowButton");
  const state: EnergyFlowNowState = {
    isNow: flow.isNow,
    goNow: flow.goNow,
    defaultChildren: () => <>{label("now")}</>,
  };
  return (
    <button
      type="button"
      data-slot="energy-flow-now"
      {...rest}
      class={composeSlotClassName(SLOTS.now, local.class)}
      data-energy-now=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) attach()?.goNow();
      }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </button>
  );
};
