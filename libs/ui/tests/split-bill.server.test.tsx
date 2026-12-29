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

test("split bill SSR: a bar alone, a first letter that is an emoji, a person of the app", async () => {
  const bar = plain(
    await renderToString(() => (
      <SplitBill people={[{ id: "a", name: "🦊 Fox" }, ...people]} total={8000}>
        <SplitBill.Bar />
      </SplitBill>
    )),
  );
  assert.match(bar, />🦊<\/span>/);
  assert.equal(bar.match(/data-split-fill/g)?.length, 4);
  assert.doesNotMatch(bar, /split-bill-(?:head|people|footer|even|total)/);
  const rows = plain(
    await renderToString(() => (
      <SplitBill people={people} total={9000} aria-label="Bill">
        <SplitBill.People aria-label="Friends">
          {(person) => (
            <SplitBill.Person class="mine" person={person()} style={{ "--gap": "2px" }}>
              {(row) => `${row.name()} owes ${row.amount()}`}
            </SplitBill.Person>
          )}
        </SplitBill.People>
      </SplitBill>
    )),
  );
  assert.match(rows, /aria-label="Friends"/);
  assert.doesNotMatch(rows, /Who pays/);
  assert.match(rows, /class="split-bill__person mine"/);
  assert.match(rows, /--split-bill-color:\s*teal;\s*--gap:\s*2px/);
  assert.match(rows, />Noor owes \$30\.00</);
});

test("split bill SSR: one person cannot be pressed, the others can", async () => {
  const html = plain(
    await renderToString(() => (
      <SplitBill people={people} total={9000}>
        <SplitBill.People>{(person) => <SplitBill.Person disabled={person().id === "mia"} person={person()} />}</SplitBill.People>
      </SplitBill>
    )),
  );
  assert.match(html.match(/<button[^>]*data-split-person="mia"[^>]*>/)![0], / disabled/);
  assert.doesNotMatch(html.match(/<button[^>]*data-split-person="you"[^>]*>/)![0], / disabled/);
});
