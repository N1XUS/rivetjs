import { useLocale } from "@rivetjs/cdk/i18n";
import { attachScrubChart } from "@rivetjs/cdk/scrub-chart";
import type { ScrubChartController, ScrubChartOptions, ScrubReading } from "@rivetjs/cdk/scrub-chart";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import type { ScrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { ScrubChartContext } from "./context.ts";
import type { ScrubChartContextValue } from "./context.ts";
import { ScrubChartPlot } from "./plot.tsx";
import { ScrubChartReadout } from "./readout.tsx";
import { createPlaces, createShape } from "./shape.ts";
import type { ShapeProps } from "./shape.ts";
import { createWords } from "./words.ts";
import type { WordsProps } from "./words.ts";

/** What an app passes to `ScrubChart` to draw one line and hear what is read. */
export interface ScrubChartRootProps extends ElementProps<"div">, ShapeProps, WordsProps {
  /** What is drawn: "Price of the last 40 days". */
  "aria-label"?: string;
  /** Id of a visible title that names the chart. */
  "aria-labelledby"?: string;
  /** The point being read, two when they are compared, `null` when nobody reads any more. */
  onScrub?: (reading: ScrubReading | null) => void;
  /** Value, change and label above the line. With `children` you decide: leave `Readout` out. @default true */
  showReadout?: boolean;
  /** Color of the line, the area and the dots. @default "accent" */
  color?: ScrubChartVariants["color"];
  /** Turns off the haptic tick at each point. */
  isSilent?: boolean;
  /** The layout, from the parts. @default Readout and Plot */
  children?: Content;
}

/** Holds the data and what is read of it, and connects the parts inside to the behaviour. */
export const ScrubChartRoot = (props: ScrubChartRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "aria-labelledby",
    "children",
    "class",
    "color",
    "curve",
    "data",
    "formatChange",
    "formatLabel",
    "formatValue",
    "isEdgeToEdge",
    "isSilent",
    "max",
    "min",
    "onScrub",
    "ref",
    "showReadout",
  ]);
  const locale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const reading = signal<ScrubReading | null>(null);
  const shape = createShape(local);
  const { chart, spoken } = createWords(local, reading, locale);

  let controller: ScrubChartController | undefined;
  let plot: HTMLElement | undefined;
  /** The points on show, to tell whether other ones have to be drawn. */
  let shownPoints = untrack(shape.points);
  const places = createPlaces(shape.points);

  const options: ScrubChartOptions = {
    get points() {
      return places();
    },
    get isSilent() {
      return untrack(() => local.isSilent);
    },
    valueText: (now) => untrack(() => spoken(now)),
    onScrub(now) {
      reading.set(now);
      local.onScrub?.(now);
    },
  };
  /** Gives the controller of the plot in the page, attached at its first use. */
  const attach = (): ScrubChartController | undefined =>
    untrack(() => {
      const element = root();
      return element && plot && (controller ??= attachScrubChart(element, options));
    });
  clientEffect(
    () => {
      const points = shape.points();
      const attached = attach();
      if (points !== shownPoints) attached?.refresh();
      shownPoints = points;
    },
    { when: "interaction" },
  );
  onCleanup(() => controller?.destroy());

  /** Lets go of a plot that left the page, unless another one has taken its place. */
  const drop: ScrubChartContextValue["drop"] = (gone) => {
    if (!gone || gone !== plot) return;
    controller?.destroy();
    controller = plot = undefined;
  };
  const context: ScrubChartContextValue = {
    ...shape,
    chart,
    name: () => local["aria-label"],
    namedBy: () => local["aria-labelledby"],
    lastWords: () => spoken({ index: local.data.length - 1 }),
    attach,
    hold(next) {
      if (plot !== next) drop(plot);
      plot = next;
    },
    drop,
  };
  return (
    <div
      data-slot="scrub-chart"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={scrubChartVariants({ color: local.color }).base({ class: local.class })}
      data-edge={local.isEdgeToEdge ? "" : undefined}
      data-scrub-chart=""
    >
      <Provider token={ScrubChartContext} value={context}>
        {local.children === undefined ? (
          <>
            {local.showReadout === false ? null : <ScrubChartReadout />}
            <ScrubChartPlot />
          </>
        ) : (
          local.children
        )}
      </Provider>
    </div>
  );
};
