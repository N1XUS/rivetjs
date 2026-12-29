// Server-target suite: BorderBeam. The CSS look must be complete without script and without a canvas host.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { BorderBeam } from "../src/components/border-beam/index.ts";

test("border beam SSR: glow is three CSS rings, no canvas host", async () => {
  const html = await renderToString(() => <BorderBeam look="glow" size={0.5} speed={2} />);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /class="effect effect-beam"/);
  assert.equal(html.match(/effect-beam__ring/g)?.length, 3);
  assert.doesNotMatch(html, /effect__canvas/);
  assert.match(html, /--border-beam-size:\s*0\.5/);
  assert.match(html, /--border-beam-duration:\s*3s/);
});

test("border beam SSR: dots, pixels and a voice draw on a canvas host instead", async () => {
  for (const node of [() => <BorderBeam />, () => <BorderBeam look="pixel" />, () => <BorderBeam look="glow" motion="voice" />]) {
    const html = await renderToString(node);
    assert.match(html, /effect__canvas/);
    assert.doesNotMatch(html, /effect-beam__ring/);
  }
});

test("border beam SSR: own colours become gradient stops", async () => {
  const html = await renderToString(() => <BorderBeam look="glow" palette={["teal", "coral"]} />);
  assert.match(html, /--border-beam-rim:\s*teal, coral, teal/);
  assert.match(html, /--border-beam-colors:[^;"]*teal \d+%[^;"]*coral \d+%/);
});

test("border beam SSR: state attributes", async () => {
  const html = await renderToString(() => <BorderBeam look="glow" status="error" isPaused isActive={false} motion="pulse" palette="ocean" />);
  for (const part of ['data-status="error"', 'data-paused="true"', 'data-active="false"', 'data-motion="pulse"', 'data-palette="ocean"'])
    assert.ok(html.includes(part), part);
});

test("border beam SSR: line is one CSS ring in the colours of the palette, no canvas host", async () => {
  const html = await renderToString(() => <BorderBeam look="line" palette={["teal", "coral"]} />);
  assert.equal(html.match(/class="effect-beam__line"/g)?.length, 1);
  assert.match(html, /class="effect-beam__line-light"/);
  assert.match(html, /--border-beam-rim:\s*teal, coral, teal/);
  assert.doesNotMatch(html, /effect__canvas|effect-beam__ring/);
});
