import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide";

import { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useChart } from "./context.ts";
import type { ScrubChartState } from "./context.ts";

const SLOTS = scrubChartVariants();

/** Props of the words above the line. */
export interface ScrubChartReadoutProps extends ElementProps<"div"> {
  /** Our own readout is hidden from a screen reader, which hears the same from the line. Yours is not. @default Value and Details */
  children?: PartChildren<ScrubChartState>;
}

/** Shows the value, the change and the label of what is read, or of the whole line. */
export const ScrubChartReadout = (props: ScrubChartReadoutProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { chart } = useChart("ScrubChart.Readout");
  return (
    <div
      aria-hidden={local.children === undefined ? "true" : undefined}
      data-slot="scrub-chart-readout"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.readout, local.class)}
    >
      {local.children === undefined ? (
        <>
          <ScrubChartValue />
          <ScrubChartDetails />
        </>
      ) : (
        renderChildren(local.children, chart)
      )}
    </div>
  );
};

/** Props of the large value above the line. */
export interface ScrubChartValueProps extends ElementProps<"span"> {
  /** What stands there in place of our own. @default the value of the point */
  children?: Content;
}

/** Shows the value of the point that is read. */
export const ScrubChartValue = (props: ScrubChartValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { chart } = useChart("ScrubChart.Value");
  return (
    <span
      data-slot="scrub-chart-value"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.value, local.class)}
    >
      <bdi>{local.children ?? chart.value()}</bdi>
    </span>
  );
};

/** Props of the small line below the value. */
export interface ScrubChartDetailsProps extends ElementProps<"span"> {
  /** What stands in it, in your order. @default Change and Label */
  children?: Content;
}

/** The small line below the value. */
export const ScrubChartDetails = (props: ScrubChartDetailsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  useChart("ScrubChart.Details");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.details, local.class)}>
      {local.children ?? (
        <>
          <ScrubChartChange />
          <ScrubChartLabel />
        </>
      )}
    </span>
  );
};

/** Props of the change from one point to another. */
export interface ScrubChartChangeProps extends ElementProps<"span"> {
  /** Stands before the number. `null`: nothing. @default an arrow that follows the direction */
  icon?: PartChildren<ScrubChartState>;
  /** What stands there in place of the number. @default the change */
  children?: Content;
}

/** Names a direction for the style sheet, which gives it a color and an arrow. */
const nameOf = (direction: number): "up" | "down" | "none" => {
  if (direction > 0) return "up";
  return direction < 0 ? "down" : "none";
};

/** Shows how much the value changed over the part on show, with an arrow. */
export const ScrubChartChange = (props: ScrubChartChangeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon", "ref"]);
  const { chart } = useChart("ScrubChart.Change");
  return (
    <span
      data-slot="scrub-chart-change"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.change, local.class)}
      data-direction={nameOf(chart.direction())}
    >
      {local.icon === undefined ? (
        <>
          <Icon data-when="up" icon={ArrowUpRight} />
          <Icon data-when="none" icon={ArrowRight} />
          <Icon data-when="down" icon={ArrowDownRight} />
        </>
      ) : (
        renderChildren(local.icon, chart)
      )}
      <bdi>{local.children ?? chart.change()}</bdi>
    </span>
  );
};

/** Props of the label below the value. */
export interface ScrubChartLabelProps extends ElementProps<"span"> {
  /** What stands there in place of our own. @default the label of the point, or of both ends */
  children?: Content;
}

/** Says which point is read, or from where to where the line goes. */
export const ScrubChartLabel = (props: ScrubChartLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { chart } = useChart("ScrubChart.Label");
  return (
    <span
      data-slot="scrub-chart-label"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.label, local.class)}
    >
      {local.children ?? chart.label()}
    </span>
  );
};
