// Server suite: `RulerSlider` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { RulerSlider } from "../src/components/ruler-slider/index.ts";

test("ruler slider SSR: a native slider with name and value, the number, marks around the value", async () => {
  const html = await renderToString(() => (
    <RulerSlider class="mine" aria-label="Weight" min={40} max={120} step={0.5} labelEvery={10} unit="kg" name="weight" defaultValue={72.5} />
  ));
  const input = html.match(/<input[^>]*>/)?.[0] ?? "";
  for (const part of [
    'type="range"',
    'aria-label="Weight"',
    'aria-valuetext="72.5 kg"',
    'min="40"',
    'max="120"',
    'step="0.5"',
    'name="weight"',
    'value="72.5"',
  ])
    assert.ok(input.includes(part), `${part} in ${input}`);
  assert.match(html, /class="ruler-slider ruler-slider--md mine"/);
  assert.match(html, /data-ruler-number[^>]*>(<!--.*?-->)*72\.5/);
  assert.match(html, /data-base="65"/);
  const labels = [...html.matchAll(/data-ruler-label[^>]*style="--at: ?(-?\d+)[^>]*>(?:<!--.*?-->)*([\d.]+)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(labels[0], ["-35", "55"]);
  assert.deepEqual(labels.at(-1), ["35", "90"]);
  assert.doesNotMatch(html, /data-active|data-text-stage/);
});

test("ruler slider SSR: a value between marks, a long ruler, no number, disabled", async () => {
  const html = await renderToString(() => <RulerSlider aria-label="Price" max={100000} value={5000.4} showValue={false} isDisabled size="sm" />);
  assert.match(html, /<input[^>]*value="5000"/);
  assert.match(html, /<input[^>]*disabled/);
  assert.ok((html.match(/data-ruler-label/g)?.length ?? 0) < 20);
  assert.match(html, />(<!--.*?-->)*5,000/);
  assert.doesNotMatch(html, /data-ruler-number/);
  assert.match(html, /ruler-slider--sm/);
});

test("ruler slider SSR: own layout, unit in front; marks stand in the ruler, off the steps too", async () => {
  const html = await renderToString(() => (
    <RulerSlider
      aria-label="Price"
      step={5}
      defaultValue={50}
      unit="USD"
      marks={[
        { at: 40, to: 62, class: "good" },
        { at: 52, children: "goal" },
      ]}
    >
      <RulerSlider.Scale class="ruler" />
      <RulerSlider.Value>
        <RulerSlider.Unit />
        <RulerSlider.Number class="big" />
      </RulerSlider.Value>
    </RulerSlider>
  ));
  const order = ["data-ruler-scale", "data-ruler-value", ">USD", "data-ruler-number"].map((part) => html.replace(/<!--.*?-->/g, "").indexOf(part));
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(order.every((at) => at > 0));
  const marks = [...html.matchAll(/<div class="ruler-slider__mark[^>]*>/g)].map(([tag]) => [
    /data-range/.test(tag),
    tag.match(/--at: ?([\d.]+)/)?.[1],
    tag.match(/--marks: ?([\d.]+)/)?.[1],
  ]);
  assert.equal(marks[0]![0], true);
  assert.deepEqual([marks[0]![1], Number(marks[0]![2]).toFixed(1)], ["8", "4.4"]);
  assert.deepEqual(marks[1], [false, "10.4", "0"]);
  assert.match(html, /ruler-slider__number big/);
});
