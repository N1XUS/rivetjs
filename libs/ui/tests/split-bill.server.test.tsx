// Server suite: `SplitBill` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SplitBill } from "../src/components/split-bill/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const people = [
  { id: "you", name: "You", image: "/you.jpg" },
  { id: "mia", name: "Mia" },
  { id: "noor", name: "Noor", color: "teal" },
];

test("split bill SSR: even parts, lines that are sliders, people that are buttons", async () => {
  const html = plain(await renderToString(() => <SplitBill class="mine" label="Dinner at Ombra" people={people} total={10000} />));
  assert.match(html, /class="split-bill mine"/);
  assert.match(html, /data-split-total[^>]*>\$100\.00</);
  // The cent that is left goes to one of them.
  assert.deepEqual(
    [...html.matchAll(/data-split-amount[^>]*>([^<]+)</g)].map(([, amount]) => amount),
    ["$33.34", "$33.33", "$33.33"],
  );
  const lines = [...html.matchAll(/<span[^>]*role="slider"[^>]*>/g)].map(([line]) => line);
  assert.equal(lines.length, 2);
  assert.match(lines[0]!, /aria-label="Between You and Mia"/);
  assert.match(lines[0]!, /aria-valuetext="You \$33\.34, Mia \$33\.33"/);
  assert.match(lines[0]!, /translateX\(calc\(33\.34cqi/);
  assert.match(html, /data-split-part="you"[^>]*translateX\(calc\(-66\.66%/);
  assert.doesNotMatch(html, /clip-path/);
  assert.match(html, /--split-bill-color:\s*teal/);
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 3);
});

test("split bill SSR: uneven, one of them is out", async () => {
  const html = plain(await renderToString(() => <SplitBill currency="EUR" defaultValue={{ you: 2000, noor: 6000 }} people={people} total={8000} />));
  assert.match(html.match(/<button[^>]*data-split-person="mia"[^>]*>/)![0], /aria-pressed="false"/);
  const [mia, noor] = [...html.matchAll(/<span[^>]*role="slider"[^>]*>/g)].map(([line]) => line);
  assert.match(mia!, /inert/);
  assert.match(mia!, /tabindex="-1"/);
  assert.match(noor!, /aria-label="Between You and Noor"/);
  assert.match(noor!, /aria-valuenow="2000"/);
});
