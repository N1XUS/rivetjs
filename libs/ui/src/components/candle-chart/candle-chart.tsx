// CandleChart: live prices as candles that join, come apart, pan, zoom and are read. Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour and drawing are `attachCandleChart` of `@rivetjs/cdk/candle-chart` on one canvas; this file is markup, words and the table.
// - The server draws the newest candles as an SVG with the same functions. The canvas takes over when the chart comes on screen.
import { attachCandleChart, EDGE, groupCandles, phaseOf, stillCandles } from "@rivetjs/cdk/candle-chart";
import type { Candle, CandleChartController } from "@rivetjs/cdk/candle-chart";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { decimalSign } from "@rivetjs/cdk/money";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { formatQuote } from "../../utils/quote.ts";

const SLOTS = candleChartVariants();
const DAY = 864e5;
const MINUTE = 6e4;
/** Rows of the table: the newest candles. */
const ROWS = 40;

type CandleChartKind = "candles" | "line" | "table";

interface CandleChartLabels {
  /** Name of the control that reads the chart candle by candle. */
  chart: string;
  now: string;
  time: string;
  open: string;
  high: string;
  low: string;
  close: string;
}

const LABELS: CandleChartLabels = {
  chart: "Prices, candle by candle",
  now: "Back to now",
  time: "Time",
  open: "Open",
  high: "High",
  low: "Low",
  close: "Close",
};

interface CandleChartRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The past, oldest first, every candle the same length. Another array starts again. */
  data: readonly Candle[];
  /** The candle of this moment. The same `time` as the last one replaces it, a later one follows it. Set it as often as prices come. */
  last?: Candle;
  /** How many neighbours are joined into one candle: 5 makes five minutes out of one. @default 1 */
  size?: number;
  /** `"table"` shows the newest candles as numbers. @default "candles" */
  kind?: CandleChartKind;
  /** Height of the plot in pixels. @default 340 */
  height?: number;
  /** Digits after the decimal sign. @default 2 */
  digits?: number;
  /** ISO 4217 code for the price above the chart. */
  currency?: string;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  /** Where the clock is: `"Europe/Rome"`. @default "UTC" */
  timeZone?: string;
  /** The candle under the mouse, the finger or the keys; `null` when none is read. */
  onRead?: (candle: Candle | null) => void;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** What is shown: the words under the price while nothing is read. */
  label?: string;
  labels?: Partial<CandleChartLabels>;
  /** Beside the price: what chooses the size and the kind. */
  children?: Content;
  class?: string;
}

const CandleChartRoot = (props: CandleChartRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "currency",
    "data",
    "digits",
    "height",
    "isSilent",
    "kind",
    "label",
    "labels",
    "last",
    "locale",
    "onRead",
    "size",
    "timeZone",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = (key: keyof CandleChartLabels): string => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const price = (value: number): string => formatQuote(value, { locale: locale(), digits: local.digits });
  const full = (value: number): string => formatQuote(value, { locale: locale(), digits: local.digits, currency: local.currency });
  const time = (value: number, options: Intl.DateTimeFormatOptions): string =>
    cachedIntl(Intl.DateTimeFormat, locale(), { timeZone: local.timeZone ?? "UTC", ...options }).format(value);
  const clock = (value: number, step: number): string =>
    time(value, step >= DAY ? { day: "numeric", month: "short" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const height = (): number => local.height ?? 340;
  const step = (): number => Math.max(1, (local.data[1]?.time ?? MINUTE) - (local.data[0]?.time ?? 0));
  const read = (candle: Candle): string =>
    `${clock(candle.time, step())} · ${words("open")} ${price(candle.open)} · ${words("high")} ${price(candle.high)} · ${words("low")} ${price(candle.low)} · ${words("close")} ${price(candle.close)}`;

  let chart: CandleChartController | undefined;
  const attach = (): CandleChartController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (chart ??= attachCandleChart(element, {
        get data() {
          return untrack(() => local.data);
        },
        get last() {
          return untrack(() => local.last);
        },
        get size() {
          return untrack(() => local.size);
        },
        get isLine() {
          return untrack(() => local.kind === "line");
        },
        get decimal() {
          return untrack(() => decimalSign(locale()));
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        format: (value) => untrack(() => full(value)),
        formatPrice: (value) => untrack(() => price(value)),
        formatAxis: (value, distance) =>
          untrack(() => formatQuote(value, { locale: locale(), digits: Math.min(local.digits ?? 2, Math.max(0, Math.ceil(-Math.log10(distance)))) })),
        formatTime: (value, distance) => untrack(() => clock(value, distance)),
        note: (candle) => untrack(() => (candle ? read(candle) : (local.label ?? ""))),
        describe: (candle) => untrack(() => read(candle)),
        onRead: (candle) => local.onRead?.(candle),
      }));
    });
  // Prices are live, so the canvas starts when it can be seen, not with the first touch.
  clientEffect(
    () => {
      void [local.data, local.last, local.size, local.kind, local.digits, local.currency, locale(), local.label];
      attach()?.refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => chart?.destroy());

  const first = untrack(() => {
    const all = local.last && local.last.time > (local.data.at(-1)?.time ?? 0) ? [...local.data, local.last] : local.data;
    const still = stillCandles(all, { size: local.size, step: step(), height: height() });
    const isNear = (y: number): boolean => Math.abs(y - still.last.y) <= 19;
    return {
      ...still,
      price: full(still.last.price),
      tag: price(still.last.price),
      count: Math.max(0, Math.ceil(all.length / (local.size ?? 1)) - 1),
      rows: still.prices
        .filter(({ y }) => y > EDGE.top - 6 && y < height() - EDGE.bottom - 24)
        .map(({ y, price: value }) => ({ y, text: isNear(y) ? "" : price(value) })),
      hours: still.times.map(({ x, time: at }) => ({ x, text: clock(at, step() * 10) })),
    };
  });
  /** As numbers. It is made anew with every new candle, not with every price. */
  const table = (): readonly Candle[] => {
    if (local.kind !== "table") return [];
    const size = local.size ?? 1;
    const { data } = local;
    const began = local.last?.time;
    const last = untrack(() => local.last);
    const all = began !== undefined && last && began > (data.at(-1)?.time ?? 0) ? [...data, last] : data;
    return groupCandles(all, size, phaseOf(all[0]?.time ?? 0, untrack(step), size))
      .slice(-ROWS)
      .toReversed();
  };
  return (
    <div
      {...rest}
      ref={root}
      class={candleChartVariants().base({ class: local.class })}
      data-candle-chart=""
      data-kind={local.kind ?? "candles"}
      data-slot="candle-chart"
      style={{ "--candle-chart-height": `${height()}px`, "--candle-chart-axis": `${EDGE.right}px` }}
    >
      <div class={SLOTS.head()} data-slot="candle-chart-head">
        <div class={SLOTS.now()}>
          <span class={SLOTS.price()} data-candle-price="" data-slot="candle-chart-price">
            {first.price}
          </span>
          <span class={SLOTS.note()} data-candle-note="" data-slot="candle-chart-note">
            {untrack(() => local.label)}
          </span>
        </div>
        {local.children}
      </div>
      <div class={SLOTS.body()}>
        <div class={SLOTS.plot()} data-candle-plot="" data-slot="candle-chart-plot" onPointerDown={(event) => attach()?.press(event)}>
          <div aria-hidden="true" class={SLOTS.still()} data-candle-still="">
            {first.rows.map((row) => (
              <span class={SLOTS.row()} style={{ top: `${row.y}px` }}>
                <span class={SLOTS.value()}>{row.text}</span>
              </span>
            ))}
            <span class={SLOTS.tag()} data-direction={first.last.isUp ? "up" : "down"} style={{ top: `${first.last.y}px` }}>
              {first.tag}
            </span>
            <span class={SLOTS.frame()}>
              <svg class={SLOTS.picture()}>
                <path class={SLOTS.up()} d={first.volumeUp} data-volume="" />
                <path class={SLOTS.down()} d={first.volumeDown} data-volume="" />
                {untrack(() => local.kind) === "line" ? (
                  <path class={SLOTS.line()} d={first.line} />
                ) : (
                  <>
                    <path class={SLOTS.up()} d={first.up} />
                    <path class={SLOTS.down()} d={first.down} />
                  </>
                )}
              </svg>
              {first.hours.map((hour) => (
                <span class={SLOTS.hour()} style={{ left: `calc(100% + ${hour.x}px)` }}>
                  {hour.text}
                </span>
              ))}
            </span>
          </div>
          <canvas aria-hidden="true" class={SLOTS.canvas()} data-candle-canvas="" />
          {(["ink", "muted", "line", "up", "down", "accent", "surface"] as const).map((name) => (
            <span class={SLOTS.color()} data-candle-color={name} />
          ))}
          <input
            type="range"
            aria-label={words("chart")}
            class={SLOTS.input()}
            max={first.count}
            min={0}
            step={1}
            tabIndex={local.kind === "table" ? -1 : 0}
            value={first.count}
            onBlur={() => attach()?.blur()}
            onInput={() => attach()?.input()}
            onKeyDown={(event) => attach()?.key(event)}
          />
          <button type="button" class={SLOTS.back()} data-candle-now="" data-slot="candle-chart-now" onClick={() => attach()?.now()}>
            {words("now")}
          </button>
        </div>
        {local.kind === "table" && (
          <div aria-label={local.label ?? words("chart")} class={SLOTS.scroll()} role="region" tabIndex={0}>
            <table class={SLOTS.table()} data-slot="candle-chart-table">
              <thead>
                <tr>
                  {(["time", "open", "high", "low", "close"] as const).map((name) => (
                    <th scope="col">{words(name)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <For each={table()} by={(candle) => candle.time}>
                  {(candle) => (
                    <tr>
                      <th scope="row">{clock(candle().time, step())}</th>
                      <td>{price(candle().open)}</td>
                      <td>{price(candle().high)}</td>
                      <td>{price(candle().low)}</td>
                      <td>{price(candle().close)}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export { CandleChartRoot };
export type { Candle, CandleChartKind, CandleChartLabels, CandleChartRootProps };
