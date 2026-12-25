// ScrubChart: one line, read by dragging along it; two fingers compare two points.
// Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachScrubChart` of `@rivetjs/cdk/scrub-chart`; this file places the points, draws them and writes the readout.
// - The path is made on the server in a box of 100 × 100 that is stretched to any size; `non-scaling-stroke` keeps the line 2 px.
//   Dots and hairlines are HTML, so they stay round and sharp.
// - A native range input with one step per point is the accessible chart: its value text is the value of the point.
import { attachScrubChart } from "@rivetjs/cdk/scrub-chart";
import type { ScrubChartController, ScrubReading } from "@rivetjs/cdk/scrub-chart";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide";

import { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import type { ScrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { areaPath, extent, linearPath, monotonePath } from "../chart/chart-math.ts";

const SLOTS = scrubChartVariants();

interface ScrubPoint {
  /** What the point stands for: a date, an hour. */
  label: string;
  value: number;
}

interface ScrubChartRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** What is drawn: "Price of the last 40 days". */
  "aria-label"?: string;
  /** Id of a visible title. */
  "aria-labelledby"?: string;
  /** In the order they are drawn, with the same distance between them. */
  data: readonly ScrubPoint[];
  /** By default the number in the language of the page. */
  formatValue?: (value: number) => string;
  /** By default the label itself. */
  formatLabel?: (label: string) => string;
  /** The change from one value to another. By default in percent, with a sign. */
  formatChange?: (value: number, from: number) => string;
  /** The point being read, two when they are compared, `null` when nobody reads any more. */
  onScrub?: (reading: ScrubReading | null) => void;
  /** Value, change and label above the line. @default true */
  showReadout?: boolean;
  /** The lowest value of the box. By default the smallest one of the data. */
  min?: number;
  /** The highest value of the box. By default the largest one of the data. */
  max?: number;
  /** @default "smooth" */
  curve?: "smooth" | "linear";
  /** @default "accent" */
  color?: ScrubChartVariants["color"];
  /**
   * Line and area run to both edges of the box, for a chart as wide as the screen or the card it is in. The first and the last
   * point stay a little inside, so no dot is cut off. `--scrub-chart-ground` lets the area run on below the box. @default false
   */
  isEdgeToEdge?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Between the readout and the line. */
  children?: Content;
  class?: string;
}

/** Free space above and below the line, in percent of the height. The dot needs it. */
const PADDING = 5;
/** Free space at both sides of a chart from edge to edge, in percent of the width: room for half a dot on a small phone. */
const SIDE = 2.5;

const ScrubChartRoot = (props: ScrubChartRootProps): JSX.Element => {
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
    "showReadout",
  ]);
  const locale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const reading = signal<ScrubReading | null>(null);
  const lastIndex = (): number => local.data.length - 1;

  /** In percent of the box. */
  const points = computed(() => {
    const { data } = local;
    const [low, high] = extent(data.map((point) => point.value));
    const min = local.min ?? low;
    const range = (local.max ?? high) - min;
    const side = local.isEdgeToEdge ? SIDE : 0;
    return data.map((point, i) => ({
      x: data.length > 1 ? side + (i / (data.length - 1)) * (100 - 2 * side) : 50,
      y: range ? 100 - PADDING - ((point.value - min) / range) * (100 - 2 * PADDING) : 50,
    }));
  });
  /** From edge to edge the line comes in from the left, in the direction it goes on. It ends at the last point: nothing is known after it. */
  const drawing = computed(() => {
    const [first, second] = points();
    if (!local.isEdgeToEdge || !first || !second) return points();
    const y = first.y - ((second.y - first.y) * first.x) / (second.x - first.x);
    return [{ x: 0, y: Math.min(100 - PADDING, Math.max(PADDING, y)) }, ...points()];
  });
  const line = computed(() => (local.curve === "linear" ? linearPath(drawing()) : monotonePath(drawing())));
  const area = (): string => {
    const last = drawing().at(-1);
    if (!local.isEdgeToEdge || !last) return areaPath(line(), drawing(), 100);
    // Twice as deep as the box: the style cuts it where `--scrub-chart-ground` ends.
    return areaPath(`${line()} L100 ${+last.y.toFixed(2)}`, [drawing()[0]!, { x: 100, y: last.y }], 1000);
  };

  const text = (value: number): string => local.formatValue?.(value) ?? value.toLocaleString(locale);
  const label = (index: number): string => {
    const point = local.data[index];
    return point ? (local.formatLabel?.(point.label) ?? point.label) : "";
  };
  const change = (value: number, from: number): string =>
    local.formatChange?.(value, from) ??
    (from ? ((value - from) / Math.abs(from)).toLocaleString(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }) : "");
  /** What is on show: without a reading the whole line. */
  const span = (now: ScrubReading | null): { from: number; to: number; isRange: boolean } => ({
    from: Math.min(now?.from ?? 0, Math.max(0, lastIndex())),
    to: Math.min(now?.index ?? lastIndex(), lastIndex()),
    isRange: now === null || now.from !== undefined,
  });
  const spoken = (now: ScrubReading): string => {
    const point = local.data[now.index];
    if (!point) return "";
    if (now.from === undefined) return `${label(now.index)}, ${text(point.value)}`;
    const from = local.data[now.from]!;
    return `${label(now.from)}, ${text(from.value)} – ${label(now.index)}, ${text(point.value)}, ${change(point.value, from.value)}`;
  };

  let chart: ScrubChartController | undefined;
  const attach = (): ScrubChartController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (chart ??= attachScrubChart(element, {
        get points() {
          return untrack(points).map(({ x, y }) => ({ x: x / 100, y: y / 100 }));
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        valueText: (now) => untrack(() => spoken(now)),
        onScrub(now) {
          reading.set(now);
          local.onScrub?.(now);
        },
      }));
    });
  let drawn = untrack(points);
  clientEffect(
    () => {
      const now = points();
      const controller = attach();
      if (drawn !== now) controller?.refresh();
      drawn = now;
    },
    { when: "interaction" },
  );
  onCleanup(() => chart?.destroy());

  const shown = computed(() => {
    const { data } = local;
    if (!data.length) return { value: "", change: "", label: "", direction: 0 };
    const { from, to, isRange } = span(reading());
    const [a, b] = [data[from]!.value, data[to]!.value];
    return {
      value: text(b),
      change: change(b, a),
      label: isRange && from !== to ? `${label(from)} – ${label(to)}` : label(to),
      direction: Math.sign(b - a),
    };
  });
  const end = () => points()[lastIndex()] ?? { x: 0, y: 0 };
  return (
    <div
      {...rest}
      ref={root}
      class={scrubChartVariants({ color: local.color }).base({ class: local.class })}
      data-edge={local.isEdgeToEdge ? "" : undefined}
      data-scrub-chart=""
      data-slot="scrub-chart"
    >
      {local.showReadout === false ? null : (
        <div aria-hidden="true" class={SLOTS.readout()} data-slot="scrub-chart-readout">
          <span class={SLOTS.value()} data-slot="scrub-chart-value">
            <bdi>{shown().value}</bdi>
          </span>
          <span class={SLOTS.details()}>
            <span class={SLOTS.change()} data-direction={shown().direction > 0 ? "up" : shown().direction < 0 ? "down" : "none"} data-slot="scrub-chart-change">
              <Icon icon={ArrowUpRight} />
              <Icon icon={ArrowRight} />
              <Icon icon={ArrowDownRight} />
              <bdi>{shown().change}</bdi>
            </span>
            <span class={SLOTS.label()} data-slot="scrub-chart-label">
              {shown().label}
            </span>
          </span>
        </div>
      )}
      {local.children}
      <div
        class={SLOTS.plot()}
        data-scrub-plot=""
        data-slot="scrub-chart-plot"
        dir="ltr"
        onPointerDown={(event) => attach()?.press(event)}
        onPointerMove={(event) => attach()?.hover(event)}
      >
        <svg aria-hidden="true" class={SLOTS.line()} data-scrub-line="" preserveAspectRatio="none" viewBox="0 0 100 100">
          <path class={SLOTS.area()} d={area()} />
          <path class={SLOTS.stroke()} d={line()} fill="none" vector-effect="non-scaling-stroke" />
        </svg>
        <div aria-hidden="true" class={SLOTS.range()} data-scrub-range="">
          <div class={SLOTS.window()}>
            <div class={SLOTS.copy()} />
          </div>
        </div>
        <span aria-hidden="true" class={SLOTS.end()} style={{ left: `${end().x}%`, top: `${end().y}%` }} hidden={!local.data.length} />
        <div aria-hidden="true" class={SLOTS.mark()} data-scrub-mark="from">
          <span class={SLOTS.dot()} data-scrub-dot="" />
        </div>
        <div aria-hidden="true" class={SLOTS.mark()} data-scrub-mark="to">
          <span class={SLOTS.dot()} data-scrub-dot="" />
        </div>
        <input
          type="range"
          aria-label={local["aria-label"]}
          aria-labelledby={local["aria-labelledby"]}
          aria-valuetext={untrack(() => spoken({ index: lastIndex() }))}
          class={SLOTS.input()}
          data-slot="scrub-chart-input"
          max={untrack(() => Math.max(0, lastIndex()))}
          min={0}
          step={1}
          value={untrack(() => Math.max(0, lastIndex()))}
          onBlur={() => attach()?.blur()}
          onInput={(event) => attach()?.input(event)}
          onKeyDown={(event) => attach()?.key(event)}
        />
      </div>
    </div>
  );
};

export { ScrubChartRoot };
export type { ScrubChartRootProps, ScrubPoint };
