import { tick } from "@rivetjs/cdk/gestures";
import { Icon } from "@rivetjs/kit/icon";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowLeft, ChevronLeft, RotateCw } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";
import type { SegmentRootProps } from "../segment/segment.tsx";
import { useHomeContext } from "./context.ts";
import type { HomePlanState, HomePlanView } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `HomePlan.BackButton`, the way out of a room. */
export interface HomePlanBackButtonProps extends ElementProps<"button"> {
  /** What stands in the button. @default an arrow, in a house a small one */
  children?: PartChildren<HomePlanState>;
}

/** Leaves the open room. There is none while the whole home is shown. */
export const HomePlanBackButton = (props: HomePlanBackButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { home, labels } = useHomeContext("HomePlan.BackButton");
  return (
    <>
      {home.room() ? (
        <button
          type="button"
          aria-label={home.floor() ? labels().backToFloor : labels().back}
          data-slot="home-plan-back"
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.back, local.class)}
          data-home-plan-back=""
          data-home-plan-controls=""
          onClick={(event) => {
            if (appFirst(local.onClick, event)) home.openRoom(null);
          }}
        >
          {local.children === undefined ? (
            home.floor() ? (
              <Icon icon={ChevronLeft} aria-hidden="true" />
            ) : (
              <Icon icon={ArrowLeft} aria-hidden="true" />
            )
          ) : (
            renderChildren(local.children, home)
          )}
        </button>
      ) : null}
    </>
  );
};

/** Props of `HomePlan.Controls`, the bar at the top. */
export interface HomePlanControlsProps extends ElementProps<"div"> {
  /** What stands in the bar. @default TurnButton and ViewSwitch */
  children?: PartChildren<HomePlanState>;
}

/** The bar at the top. The flat plan leaves room for it, and only when it is there. */
export const HomePlanControls = (props: HomePlanControlsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { bar, home } = useHomeContext("HomePlan.Controls");
  return (
    <div
      data-slot="home-plan-controls"
      {...rest}
      ref={(element) => {
        bindRef(element, bar as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.controls, local.class)}
      data-home-plan-controls=""
    >
      {local.children === undefined ? (
        home.floor() ? (
          <>
            <HomePlanViewSwitch />
            <HomePlanTurnButton />
          </>
        ) : (
          <>
            <HomePlanTurnButton />
            <HomePlanViewSwitch />
          </>
        )
      ) : (
        renderChildren(local.children, home)
      )}
    </div>
  );
};

/** Props of `HomePlan.TurnButton`: how far, and what stands in it. */
export interface HomePlanTurnButtonProps extends ElementProps<"button"> {
  /** How far one press turns the home, in degrees. @default -90 */
  by?: number;
  /** What stands in the button. @default a round arrow */
  children?: PartChildren<HomePlanState>;
}

/** Turns the standing home. The whole house always stands. A flat home has nothing to turn, and the button is not seen. */
export const HomePlanTurnButton = (props: HomePlanTurnButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["by", "children", "class", "disabled", "onClick", "ref"]);
  const { home, labels } = useHomeContext("HomePlan.TurnButton");
  return (
    <button
      type="button"
      aria-label={labels().turn}
      data-slot="home-plan-turn"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.turn, local.class)}
      disabled={local.disabled || (home.view() !== "3d" && !home.isWhole())}
      onClick={(event) => {
        if (!appFirst(local.onClick, event)) return;
        tick(8);
        home.turnBy(local.by ?? -90);
      }}
    >
      {local.children === undefined ? (
        <Icon icon={RotateCw} aria-hidden="true" />
      ) : (
        renderChildren(local.children, home)
      )}
    </button>
  );
};

/** Props of `HomePlan.ViewSwitch`, a [Segment](/components/segment/) whose keys are `"flat"` and `"3d"`. */
export interface HomePlanViewSwitchProps extends Omit<
  SegmentRootProps,
  "class" | "defaultSelectedKey" | "onSelectionChange" | "selectedKey"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Items with the ids `"flat"` and `"3d"`. @default both, in words */
  children?: Content;
}

/** Switches between the home from above and the standing one. */
export const HomePlanViewSwitch = (props: HomePlanViewSwitchProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { home, labels } = useHomeContext("HomePlan.ViewSwitch");
  return (
    <SegmentRoot
      aria-label={labels().view}
      size="sm"
      {...rest}
      class={composeSlotClassName(SLOTS.view, local.class)}
      selectedKey={home.view()}
      onSelectionChange={(key) => home.setView(key as HomePlanView)}
    >
      {local.children ?? (
        <>
          <SegmentItem id="flat">{labels().flat}</SegmentItem>
          <SegmentItem id="3d">{labels().standing}</SegmentItem>
        </>
      )}
    </SegmentRoot>
  );
};
