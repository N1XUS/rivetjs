// Server suite of the parts of `LightPad`: what the app gives a part stands in the markup next to what is ours.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { LightPad } from "../src/components/light-pad/index.ts";

test("light pad SSR: a style of the app stays next to the colors of the light", async () => {
  const html = await renderToString(() => <LightPad label="Lamp" style={{ "--light-pad-radius": "8px" }} />);
  const style = /data-slot="light-pad"[^>]*style="([^"]*)"|style="([^"]*)"[^>]*data-slot="light-pad"/.exec(html);
  const text = style?.[1] ?? style?.[2] ?? "";
  assert.match(text, /--light-pad-radius:\s*8px/);
  assert.match(text, /--light-pad-tone-1:/);
});
