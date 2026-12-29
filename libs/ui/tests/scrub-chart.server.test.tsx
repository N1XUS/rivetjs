// Server suite: `ScrubChart` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { ScrubChart } from "../src/components/scrub-chart/index.ts";

const text = (html: string) => html.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, "|");
const DATA = [
  { label: "Mon", value: 100 },
  { label: "Tue", value: 80 },
  { label: "Wed", value: 125 },
];

test("scrub chart SSR: the line, the whole range in the readout, a slider with one step per point", async () => {
  const html = await renderToString(() => <ScrubChart class="mine" aria-label="Price" data={DATA} formatValue={(value) => `$${value}`} curve="linear" />);
  assert.match(html, /class="scrub-chart scrub-chart--accent mine"/);
  assert.match(html, /d="M0 55 L50 95 L100 5"/);
  assert.match(html, /d="M0 55 L50 95 L100 5 L100 100 L0 100 Z"/);
  assert.match(html, /vector-effect="non-scaling-stroke"/);
  const input = html.match(/<input[^>]*>/)?.[0] ?? "";
  for (const part of ['type="range"', 'aria-label="Price"', 'aria-valuetext="Wed, $125"', 'min="0"', 'max="2"', 'value="2"'])
    assert.ok(input.includes(part), `${part} in ${input}`);
  const plain = text(html);
  assert.match(plain, /\$125/);
  assert.match(plain, /\+25%/);
  assert.match(plain, /Mon – Wed/);
  assert.match(html, /data-direction="up"/);
  assert.doesNotMatch(html, /data-reading|data-gliding/);
});

test("scrub chart SSR: from edge to edge the line comes in from the left, the area goes on to the right, no point sits on an edge", async () => {
  const render = (data: typeof DATA) => renderToString(() => <ScrubChart isEdgeToEdge aria-label="Price" data={data} curve="linear" />);
  const html = await render(DATA);
  assert.match(html, /data-edge/);
  // Points at 2.5, 50 and 97.5 %. The first piece goes on in the direction of the line.
  assert.match(html, /d="M0 52\.89 L2\.5 55 L50 95 L97\.5 5"/);
  assert.match(html, /d="M0 52\.89 L2\.5 55 L50 95 L97\.5 5 L100 5 L100 1000 L0 1000 Z"/);
  assert.match(html, /left:\s*97\.5%/);
  for (const data of [[], [DATA[0]!]]) assert.doesNotMatch(await render(data), /NaN|undefined|Infinity/);
});

test("scrub chart SSR: no readout, a flat line, one point, no data", async () => {
  const flat = await renderToString(() => <ScrubChart aria-label="Flat" data={[DATA[0]!, DATA[0]!]} showReadout={false} color="success" />);
  assert.match(flat, /d="M0 50 L100 50"/);
  assert.match(flat, /scrub-chart--success/);
  assert.doesNotMatch(flat, /scrub-chart__readout/);
  const one = await renderToString(() => <ScrubChart aria-label="One" data={[DATA[0]!]} />);
  assert.doesNotMatch(one, /NaN|–/);
  const none = await renderToString(() => <ScrubChart aria-label="None" data={[]} />);
  assert.doesNotMatch(none, /NaN|undefined|Infinity/);
});

test("scrub chart SSR: own order, own words and icon, something on a point", async () => {
  const html = await renderToString(() => (
    <ScrubChart aria-label="Price" data={DATA} style={{ color: "red" }}>
      <ScrubChart.Plot>
        <ScrubChart.Point index={1}>
          <button>Bought</button>
        </ScrubChart.Point>
        <ScrubChart.Point index={2} />
        <ScrubChart.Tip />
      </ScrubChart.Plot>
      <ScrubChart.Readout>
        <ScrubChart.Change icon={null}>Up a lot</ScrubChart.Change>
      </ScrubChart.Readout>
    </ScrubChart>
  ));
  assert.ok(html.indexOf('data-slot="scrub-chart-plot"') < html.indexOf('data-slot="scrub-chart-readout"'));
  assert.match(html, /left:\s*50%;\s*top:\s*95%[^>]*><button>Bought/);
  assert.match(html, /style="color:\s*red;?"/);
  assert.equal(html.match(/scrub-chart__pin/g)?.length, 1);
  assert.match(html, /--scrub-chart-at:\s*100cqi/);
  assert.doesNotMatch(html, /data-when=|scrub-chart__value/);
  assert.match(text(html), /Up a lot/);
});
