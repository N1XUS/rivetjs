// Server-target suite: WaveTransition. The right view is there and the other one is inert before any script runs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { WaveTransition, type WaveTransitionRootProps } from "../src/components/wave-transition/index.ts";

const page = (props: WaveTransitionRootProps = {}) =>
  renderToString(() => (
    <WaveTransition id="w" {...props}>
      <WaveTransition.Content>
        <WaveTransition.From>Draft</WaveTransition.From>
        <WaveTransition.To>Sent</WaveTransition.To>
      </WaveTransition.Content>
      <WaveTransition.Trigger>Send</WaveTransition.Trigger>
    </WaveTransition>
  ));
const tag = (html: string, slot: string) => html.match(new RegExp(`<[^>]*data-slot="wave-transition-${slot}"[^>]*>`))?.[0] ?? "";

test("wave transition SSR: From shows, To is inert", async () => {
  const html = await page();
  assert.doesNotMatch(tag(html, "from"), /inert/);
  assert.match(tag(html, "to"), / inert/);
  assert.doesNotMatch(html, /data-active|<canvas|<svg|wave-transition__cover/);
  assert.match(tag(html, "trigger"), /^<button/);
});

test("wave transition SSR: isActive and defaultActive show To", async () => {
  for (const props of [{ isActive: true }, { defaultActive: true }]) {
    const html = await page(props);
    assert.match(tag(html, "from"), / inert/);
    assert.doesNotMatch(tag(html, "to"), /inert/);
    assert.match(html, /data-active="true"/);
  }
});

test("wave transition SSR: the covering button is named by the shown view, or by triggerLabel with a pressed state", async () => {
  const plain = tag(await page({ trigger: "content" }), "cover");
  assert.match(plain, /^<button/);
  assert.match(plain, /aria-labelledby="w-from"/);
  assert.doesNotMatch(plain, /aria-pressed/);
  assert.match(tag(await page({ trigger: "content", isActive: true }), "cover"), /aria-labelledby="w-to"/);
  const labelled = tag(await page({ trigger: "content", triggerLabel: "Show details" }), "cover");
  assert.match(labelled, /aria-label="Show details"/);
  assert.match(labelled, /aria-pressed="false"/);
});

test("wave transition SSR: isDisabled turns the buttons off", async () => {
  assert.match(tag(await page({ isDisabled: true }), "trigger"), / disabled/);
  assert.match(tag(await page({ isDisabled: true, trigger: "content" }), "cover"), / disabled/);
});
