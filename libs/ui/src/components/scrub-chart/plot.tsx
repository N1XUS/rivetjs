import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useChart } from "./context.ts";
import type { ScrubChartState } from "./context.ts";

const SLOTS = scrubChartVariants();

/** Props of the box the line is drawn in. */
export interface ScrubChartPlotProps extends ElementProps<"div"> {
  /** On top of the line: `Point`, `Tip`, anything of yours placed by `position: absolute`. */
  children?: Content;
}

/** The line, and the area a finger reads it in. */
export const ScrubChartPlot = (props: ScrubChartPlotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown", "onPointerMove", "ref"]);
  const { area, attach, drop, hold, lastWords, line, name, namedBy, points } = useChart("ScrubChart.Plot");
  const lastIndex = untrack(() => Math.max(0, points().length - 1));
  /** Where the line ends: a dot stands there while nobody reads. */
  const end = () => points().at(-1) ?? { x: 0, y: 0 };
  let plot: HTMLElement | undefined;
  onCleanup(() => drop(plot));
  return (
    <div
      data-slot="scrub-chart-plot"
      {...rest}
      ref={(element) => {
        hold((plot = element));
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.plot, local.class)}
      data-scrub-plot=""
      dir="ltr"
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
      onPointerMove={(event) => {
        if (appFirst(local.onPointerMove, event)) attach()?.hover(event);
      }}
    >
      <svg
        aria-hidden="true"
        class={SLOTS.line()}
        data-scrub-line=""
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        <path class={SLOTS.area()} d={area()} />
        <path class={SLOTS.stroke()} d={line()} fill="none" vector-effect="non-scaling-stroke" />
      </svg>
      <div aria-hidden="true" class={SLOTS.range()} data-scrub-range="">
        <div class={SLOTS.window()}>
          <div class={SLOTS.copy()} />
        </div>
      </div>
      <span
        aria-hidden="true"
        class={SLOTS.end()}
        style={{ left: `${end().x}%`, top: `${end().y}%` }}
        hidden={!points().length}
      />
      {local.children}
      <div aria-hidden="true" class={SLOTS.mark()} data-scrub-mark="from">
        <span class={SLOTS.dot()} data-scrub-dot="" />
      </div>
      <div aria-hidden="true" class={SLOTS.mark()} data-scrub-mark="to">
        <span class={SLOTS.dot()} data-scrub-dot="" />
      </div>
      <input
        type="range"
        aria-label={name()}
        aria-labelledby={namedBy()}
        aria-valuetext={untrack(lastWords)}
        class={SLOTS.input()}
        data-scrub-input=""
        data-slot="scrub-chart-input"
        max={lastIndex}
        min={0}
        step={1}
        value={lastIndex}
        onBlur={() => attach()?.blur()}
        onInput={(event) => attach()?.input(event)}
        onKeyDown={(event) => attach()?.key(event)}
      />
    </div>
  );
};

/** Props of something that stands on the line. */
export interface ScrubChartPointProps extends ElementProps<"span"> {
  /** Which point of `data` it stands on. */
  index: number;
  /** Centred on the point. A button in it keeps its press. @default a dot */
  children?: Content;
}

/** Something that stands on the line: the day somebody bought, a note. */
export const ScrubChartPoint = (props: ScrubChartPointProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "index", "ref", "style"]);
  const { points } = useChart("ScrubChart.Point");
  /** Its place in the box. Without such a point it is hidden. */
  const place = () => points()[local.index];
  return (
    <span
      data-slot="scrub-chart-point"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.point, local.class)}
      style={{ left: `${place()?.x ?? 0}%`, top: `${place()?.y ?? 0}%`, ...styleOf(local.style) }}
      hidden={!place()}
    >
      {local.children ?? <span class={SLOTS.pin()} />}
    </span>
  );
};

/** Props of the words that go with the finger. */
export interface ScrubChartTipProps extends ElementProps<"div"> {
  /** The words above the line, by what is read. @default the label of the point */
  children?: PartChildren<ScrubChartState>;
}

/** Words above the line that go with the finger and stay inside the box. */
export const ScrubChartTip = (props: ScrubChartTipProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { chart, points } = useChart("ScrubChart.Tip");
  /** How far along the box the finger is, in percent. The style keeps the words inside with it. */
  const x = () => points()[chart.reading()?.index ?? points().length - 1]?.x ?? 0;
  return (
    <div aria-hidden="true" class={SLOTS.rider()} data-scrub-mark="to">
      <div
        data-slot="scrub-chart-tip"
        {...rest}
        ref={local.ref}
        class={composeSlotClassName(SLOTS.tip, local.class)}
        style={{ "--scrub-chart-at": `${x()}cqi`, ...styleOf(local.style) }}
      >
        {local.children === undefined ? chart.label() : renderChildren(local.children, chart)}
      </div>
    </div>
  );
};
