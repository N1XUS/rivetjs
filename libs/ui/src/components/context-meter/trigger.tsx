import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { AnimatedNumberRoot } from "../animated-number/animated-number.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { ProgressCircle } from "../progress-circle/index.ts";
import { useMeter } from "./context.ts";
import type { ContextMeterState } from "./types.ts";

const SLOTS = contextMeterVariants();

/** Props of the button that opens the panel. */
export interface ContextMeterTriggerProps extends Omit<ButtonRootProps, "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Replaces the ring and the number; a function gets the state. */
  children?: Content | ((state: ContextMeterState) => Content);
}

/** Opens the panel, and shows how full the memory is as a ring and a number. */
export const ContextMeterTrigger = (props: ContextMeterTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { meter, label, percentText } = useMeter("ContextMeter.Trigger");
  return (
    <ButtonRoot
      variant="ghost"
      size="sm"
      data-slot="context-meter-trigger"
      aria-label={label("trigger")(percentText(meter.percent()))}
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-full={meter.isNearlyFull() ? "true" : undefined}
    >
      {local.children === undefined ? (
        <>
          <ContextMeterRing />
          <ContextMeterPercent />
        </>
      ) : (
        renderChildren(local.children, meter)
      )}
    </ButtonRoot>
  );
};

/** Props of the ring in the button. */
export interface ContextMeterRingProps {
  /** Class of the element around the ring. */
  class?: string;
  /** How large the ring is drawn. @default "sm" */
  size?: "sm" | "md" | "lg";
}

/** Draws the used share as a ring, amber from `warnAt` on. */
export const ContextMeterRing = (props: ContextMeterRingProps): JSX.Element => {
  const { meter } = useMeter("ContextMeter.Ring");
  return (
    <span aria-hidden="true" class={props.class} data-slot="context-meter-ring">
      <ProgressCircle
        color={meter.isNearlyFull() ? "warning" : "accent"}
        size={props.size ?? "sm"}
        value={meter.percent()}
      >
        <ProgressCircle.Track>
          <ProgressCircle.TrackCircle />
          <ProgressCircle.FillCircle />
        </ProgressCircle.Track>
      </ProgressCircle>
    </span>
  );
};

/** Props of the number next to the ring. */
export interface ContextMeterPercentProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Writes the used share next to the ring; its digits roll. */
export const ContextMeterPercent = (props: ContextMeterPercentProps): JSX.Element => {
  const { meter, percentText } = useMeter("ContextMeter.Percent");
  return (
    <AnimatedNumberRoot
      data-slot="context-meter-percent"
      class={composeSlotClassName(SLOTS.percent, props.class)}
      value={meter.percent()}
      formatText={percentText}
    />
  );
};
