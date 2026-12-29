// Server suite: `BarList` prints the final order, the shares and the values.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { BarList } from "../src/components/bar-list/index.ts";

const items = [
  { label: "Docs", value: 25 },
  { label: "Home", value: 100, href: "/" },
  { label: "Blog", value: 50 },
];
const labels = (html: string) => [...html.matchAll(/data-slot="bar-list-label"[^>]*>(.*?)<\/span>/gs)].map((match) => match[1]!.replace(/<[^>]*>/g, ""));

test("bar list SSR: ranked list, bars, links", async () => {
  const html = await renderToString(() => <BarList items={items} aria-label="Top pages" format={{ style: "unit", unit: "percent" }} />);
  assert.match(html, /<ol[^>]*aria-label="Top pages"/);
  assert.deepEqual(labels(html), ["Home", "Blog", "Docs"]);
  assert.deepEqual(
    [...html.matchAll(/--bar-list-share:\s*([\d.]+)/g)].map((match) => match[1]),
    ["1", "0.5", "0.25"],
  );
  assert.match(html, /<a[^>]*href="\/"/);
  assert.match(html, /100%/);
});

test("bar list SSR: own order, own maximum, parts, nothing to show", async () => {
  assert.deepEqual(labels(await renderToString(() => <BarList items={items} sort="none" />)), ["Docs", "Home", "Blog"]);
  assert.deepEqual(labels(await renderToString(() => <BarList items={items} sort="ascending" />)), ["Docs", "Blog", "Home"]);
  const parts = await renderToString(() => (
    <BarList max={200}>
      <BarList.Item label="One" value={50} />
      <BarList.Item label="Two" value={300}>
        many
      </BarList.Item>
    </BarList>
  ));
  assert.match(parts, /--bar-list-share:\s*0\.25/);
  assert.match(parts, /--bar-list-share:\s*1[^.\d]/);
  assert.match(parts, /many/);
  assert.match(await renderToString(() => <BarList items={[{ label: "None", value: 0 }]} />), /--bar-list-share:\s*0[^.\d]/);
});
