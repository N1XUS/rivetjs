// Server suite: `SelectGrid` arrives with its selection and its number of columns.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { SelectGrid } from "../src/components/select-grid/index.ts";

const items = () => (
  <>
    <SelectGrid.Item id="pine">
      <img src="/pine.jpg" alt="Pine forest" />
    </SelectGrid.Item>
    <SelectGrid.Item id="dune" isDisabled>
      <img src="/dune.jpg" alt="Dunes" />
    </SelectGrid.Item>
  </>
);

test("select grid SSR: a named group of toggle buttons, four in a row", async () => {
  const html = await renderToString(() => (
    <SelectGrid class="mine" aria-label="Photos">
      {items()}
    </SelectGrid>
  ));
  assert.match(html, /class="select-grid mine"/);
  assert.match(html, /role="group"/);
  assert.match(html, /aria-label="Photos"/);
  assert.match(html, /--select-grid-columns:\s?4/);
  assert.match(html, /<button[^>]*data-key="pine"[^>]*aria-pressed="false"/);
  assert.match(html, /<button[^>]*data-key="dune"[^>]*disabled/);
});

test("select grid SSR: values and signals", async () => {
  const picked = signal<ReadonlySet<string>>(new Set(["pine"]));
  const html = await renderToString(() => (
    <SelectGrid selectedKeys={picked} columns={3} onColumnsChange={() => {}} aria-label="Photos">
      {items()}
    </SelectGrid>
  ));
  assert.match(html, /--select-grid-columns:\s?3/);
  assert.match(html, /data-key="pine"[^>]*aria-pressed="true"/);
  assert.match(html, /data-key="dune"[^>]*aria-pressed="false"/);
});
