// Server-target suite: GeneratingFrame. The box has its final size, a named progressbar and the hidden content before any
// script runs; a finished one is only its content.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { GeneratingFrame, type GeneratingFrameRootProps } from "../src/components/generating-frame/index.ts";
import { FIRST_RENDER, partsOf } from "./generating-frame.markup.ts";

const page = (props: GeneratingFrameRootProps = {}) =>
  renderToString(() => (
    <GeneratingFrame {...props}>
      <img src="/lake.jpg" alt="A lake" />
    </GeneratingFrame>
  ));

test("generating frame SSR: size, progressbar, hidden content", async () => {
  const html = await page({ progress: 45 });
  assert.match(html, /aspect-ratio:\s*1\.6/);
  assert.match(html, /role="progressbar"/);
  assert.match(html, /aria-label="Drawing"/);
  assert.match(html, /aria-valuenow="45"/);
  assert.match(html, /Drawing 45\s?%/);
  assert.match(html, /generating-frame__content"[^>]* inert/);
  assert.deepEqual(partsOf(html), FIRST_RENDER.generating);
});

test("generating frame SSR: unknown progress has no value and no percentage", async () => {
  const html = await page({ label: "Mixing" });
  assert.doesNotMatch(html, /aria-valuenow|Mixing \d/);
  assert.match(html, /Mixing/);
});

test("generating frame SSR: a finished one is its content alone", async () => {
  const html = await page({ isDone: true, ratio: 1 });
  assert.deepEqual(partsOf(html), FIRST_RENDER.done);
  assert.doesNotMatch(html, / inert|progressbar/);
  assert.match(html, /data-state="done"/);
});

test("generating frame SSR: error is an alert with the retry", async () => {
  const html = await page({ status: "error", errorLabel: "No connection", retry: <button type="button">Again</button> });
  assert.deepEqual(partsOf(html), FIRST_RENDER.error);
  assert.match(html, /role="alert"[^]*No connection[^]*Again/);
  assert.doesNotMatch(html, /progressbar/);
});
