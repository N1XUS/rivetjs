// Server suite: `PriceRange` at rest. The whole graph is on the page before any script.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { PriceRange } from "../src/components/price-range/index.ts";

const plain = (html: string) => html.replace(/<!--.*?-->/g, "");
const values = [900, 1200, 1250, 1800, 1800, 2400, 3100, 9900, 25000];
const tags = (html: string, attribute: string) => [...html.matchAll(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`, "g"))].map((match) => match[0]);

test("price range SSR: open, with the graph, names and money", async () => {
  const html = plain(await renderToString(() => <PriceRange class="mine" values={values} max={20000} currency="EUR" locale="en-US" />));
  assert.match(html, /class="price-range mine"/);
  assert.match(html, /data-full/);
  assert.match(html, /--price-from:\s?0/);
  assert.match(html, /--price-to:\s?1/);
  const [from, to] = tags(html, "data-price-field=");
  assert.match(from!, /value="0"/);
  assert.match(from!, /aria-label="Lowest price"/);
  assert.match(from!, /inputmode="numeric"/);
  assert.match(to!, /value="200\+"/);
  const sliders = tags(html, 'type="range"');
  assert.equal(sliders.length, 2);
  assert.match(sliders[1]!, /aria-valuetext="No upper limit"/);
  assert.match(sliders[1]!, /max="20000"/);
  assert.match(tags(html, "data-price-clear")[0]!, /inert/);
  assert.equal(html.match(/data-price-line[^>]*d="M[^"]{200,}"/g)?.length, 2);
  assert.doesNotMatch(html, /type="hidden"/);
});

test("price range SSR: the curve does not depend on the range", async () => {
  const curves = async (value: readonly [number | null, number | null]) =>
    [
      ...plain(await renderToString(() => <PriceRange values={values} max={20000} defaultValue={value} />)).matchAll(
        /data-price-(?:line|area)[^>]*? d="([^"]*)"/g,
      ),
    ].map((match) => match[1]);
  assert.deepEqual(await curves([null, null]), await curves([1500, 3000]));
  assert.equal((await curves([null, null])).length, 4);
});

test("price range SSR: a range, names in a form, the button", async () => {
  const html = plain(
    await renderToString(() => (
      <PriceRange values={values} max={20000} defaultValue={[1200, 2000]} currency="EUR" locale="en-US" fromName="from" toName="to">
        <PriceRange.Fields />
        <PriceRange.Graph />
        <PriceRange.Action />
      </PriceRange>
    )),
  );
  assert.match(html, /Show 4 products/);
  assert.match(html, /name="from" value="1200"/);
  assert.match(html, /name="to" value="2000"/);
  assert.match(tags(html, 'type="range"')[0]!, /aria-valuetext="€12"/);
  assert.doesNotMatch(tags(html, "data-price-clear")[0]!, /inert/);
  assert.doesNotMatch(html, /data-full/);
});

test("price range SSR: nothing in the range, dots, a symbol after the number", async () => {
  const empty = plain(
    await renderToString(() => (
      <PriceRange values={values} max={20000} defaultValue={[4000, 6000]}>
        <PriceRange.Action />
      </PriceRange>
    )),
  );
  assert.match(empty, /data-empty/);
  assert.match(empty, /Nothing here\. Show the nearest/);
  const dots = plain(await renderToString(() => <PriceRange values={values} max={20000} form="dots" defaultValue={[null, 2000]} />));
  assert.match(dots, /data-pieces/);
  assert.equal(tags(dots, "data-price-in")[0]!.match(/M/g)?.length, 5);
  const local = plain(
    await renderToString(() => (
      <I18nProvider locale="uk-UA">
        <PriceRange values={values} max={20000} currency="UAH" labels={{ from: "Від" }} />
      </I18nProvider>
    )),
  );
  assert.match(local, /data-side="end"/);
  assert.match(local, /₴/);
  assert.match(local, /aria-label="Від"/);
});
