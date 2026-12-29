// Server suite: what the options of a chart change in the markup, and that none of them lands on the figure as an attribute.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AreaChart, BarChart, DonutChart, LineChart, Sparkline } from "../src/components/chart/index.ts";

const data = [
  { day: "Mon", a: 4, b: 2 },
  { day: "Tue", a: 8, b: 6 },
];
const shared = {
  data,
  index: "day",
  series: [{ key: "a" }, { key: "b", label: "Second" }],
  height: 100,
  minValue: 0,
  maxValue: 10,
  valueFormatter: (value: number) => `${value} kg`,
  indexFormatter: (value: string | number) => `on ${value}`,
  showLegend: true,
  showGrid: true,
  showXAxis: true,
  showYAxis: true,
  showTooltip: true,
  id: "figure",
  title: "Weights",
};
const attributesOf = (html: string): string[] =>
  html
    .match(/<figure([^>]*)>/)![1]!
    .replace(/="[^"]*"/g, "")
    .trim()
    .split(/\s+/)
    .filter((name) => name !== "data-b" && name !== "data-rk")
    .sort();

test("charts: options stay out of the attributes of the figure, attributes of the app stay in", async () => {
  const figure = ["class", "data-slot", "id", "style", "title"];
  const line = await renderToString(() => <LineChart {...shared} curve="linear" showDots connectNulls />);
  const area = await renderToString(() => <AreaChart {...shared} stacked curve="monotone" />);
  const bar = await renderToString(() => <BarChart {...shared} stacked orientation="vertical" categoryWidth="1rem" />);
  const horizontal = await renderToString(() => <BarChart {...shared} stacked orientation="horizontal" categoryWidth="1rem" />);
  const spark = await renderToString(() => <Sparkline {...shared} curve="linear" />);
  assert.deepEqual(attributesOf(line), figure);
  assert.deepEqual(attributesOf(area), figure);
  assert.deepEqual(attributesOf(bar), figure);
  assert.deepEqual(attributesOf(horizontal), [...figure, "data-orientation"].sort());
  assert.deepEqual(attributesOf(spark), [...figure, "data-hide-y-axis"].sort());
  assert.match(horizontal, /--chart-height:100px;\s*--chart-y-axis-width:1rem/);
});

test("charts: legend, grid, axes and tooltip can each be left out, upright and on the side", async () => {
  const parts = ["chart__legend", "chart__grid", "chart__x-axis", "chart__y-axis", "chart__tooltip"];
  const shown = (html: string) => parts.filter((part) => new RegExp(`class="${part}"`).test(html));
  for (const orientation of ["vertical", "horizontal"] as const) {
    assert.deepEqual(shown(await renderToString(() => <BarChart {...shared} orientation={orientation} />)), parts, orientation);
    const bare = await renderToString(() => (
      <BarChart {...shared} orientation={orientation} showLegend={false} showGrid={false} showXAxis={false} showYAxis={false} showTooltip={false} />
    ));
    assert.deepEqual(shown(bare), [], orientation);
    assert.match(bare, /data-hide-y-axis/);
    assert.doesNotMatch(bare, /tabindex/i);
    const single = await renderToString(() => <BarChart data={data} index="day" series={[{ key: "a" }]} orientation={orientation} />);
    assert.equal(shown(single).includes("chart__legend"), false, "one series needs no legend");
  }
});

test("charts: no tick above a given maximum, stacked areas close along the one below", async () => {
  const html = await renderToString(() => <AreaChart {...shared} stacked curve="linear" maxValue={15} />);
  assert.deepEqual(
    [...html.matchAll(/class="chart__y-label"[^>]*>([^<]*)</g)].map((match) => match[1]),
    ["0 kg", "5 kg", "10 kg", "15 kg"],
  );
  const areas = [...html.matchAll(/class="chart__area" d="([^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(areas, ["M0 73.33 L100 46.67 L100 100 L0 100 Z", "M0 60 L100 6.67 L100 46.67 L0 73.33 Z"]);
});

test("donut chart: shares and dashes; without any value there is no division by zero", async () => {
  const parts = [
    { key: "a", label: "A", value: 3 },
    { key: "b", label: "B", value: 1, color: "red" },
  ];
  const html = await renderToString(() => <DonutChart data={parts} centerLabel="all" />);
  assert.match(html, /aria-label="A: 3 \(75%\), B: 1 \(25%\)"/);
  assert.deepEqual(
    [...html.matchAll(/stroke-dasharray="([^"]*)" stroke-dashoffset="([^"]*)"/g)].map((match) => match[1]),
    ["187.296 64.032", "61.632 189.696"],
  );
  const empty = await renderToString(() => <DonutChart data={[{ key: "a", label: "A", value: 0 }]} showLegend={false} aria-label="Nothing yet" />);
  assert.match(empty, /aria-label="Nothing yet"/);
  assert.match(empty, /A: 0 \(0%\)/);
  assert.doesNotMatch(empty, /NaN|chart__legend/);
});
