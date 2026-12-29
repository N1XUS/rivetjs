// Server suite: `RadialDial` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { RadialDial } from "../src/components/radial-dial/index.ts";

const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");

test("radial dial SSR: a native slider with name and value, the scale, the handle and the number at the value", async () => {
  const html = plain(
    await renderToString(() => (
      <RadialDial class="mine" aria-label="Temperature" min={10} max={40} step={0.5} unit="degrees" name="heat" defaultValue={21.5} color="tomato" />
    )),
  );
  const input = html.match(/<input[^>]*>/)?.[0] ?? "";
  for (const part of [
    'type="range"',
    'dir="ltr"',
    'aria-label="Temperature"',
    'aria-valuetext="21.5 degrees"',
    'min="10"',
    'max="40"',
    'step="0.5"',
    'name="heat"',
    'value="21.5"',
  ])
    assert.ok(input.includes(part), `${part} in ${input}`);
  assert.match(html, /class="radial-dial radial-dial--md mine"/);
  assert.match(html, /--radial-dial-color: ?tomato/);
  assert.equal(html.match(/data-dial-mark/g)?.length, 61);
  assert.equal(html.match(/data-size="major"/g)?.length, 7);
  // 23 steps of 5 degrees.
  assert.match(html, /rotate\(-35deg\)/);
  assert.match(html, /data-at="23"[^>]*--near: ?1\.00[^>]*--lit: ?1\.00/);
  assert.doesNotMatch(html, /data-at="50"[^>]*--(near|lit)/);
  assert.deepEqual(
    [...html.matchAll(/data-dial-place[^>]*>([^<]*)/g)].map((m) => m[1]),
    ["2", "1"],
  );
  assert.match(html, /data-dial-small[^>]*>\.5</);
  assert.doesNotMatch(html, /data-active|data-held/);
  // The middle, and what is written under the number: the page's.
  // The touch area, the number, what stands below it.
  assert.equal(html.match(/data-dial-middle/g)?.length, 3);
});

test("radial dial SSR: empty places in front, own formats, colour from the value, fine steps, disabled", async () => {
  const html = plain(
    await renderToString(() => (
      <RadialDial
        aria-label="Budget"
        max={1200}
        step={10}
        value={() => 90}
        isDisabled
        size="sm"
        color={(value) => (value > 100 ? "red" : "green")}
        valueText={(value) => `${value} euros`}
      />
    )),
  );
  assert.deepEqual(
    [...html.matchAll(/data-dial-place[^>]*>([^<]*)/g)].map((m) => m[1]),
    ["", "", "", "9", "0"],
  );
  assert.match(html, /--empty: ?2\.5/);
  assert.match(html, /--radial-dial-color: ?green/);
  assert.match(html, /aria-valuetext="90 euros"/);
  assert.match(html, /<input[^>]*disabled/);
  assert.match(html, />1,200</);
  assert.ok((html.match(/data-dial-mark/g)?.length ?? 0) <= 76);
});
