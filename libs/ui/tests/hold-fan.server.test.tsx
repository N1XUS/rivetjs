// Server suite: `HoldFan` at rest: the trigger, and nothing of the menu.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { HoldFan } from "../src/components/hold-fan/index.ts";

const menu = () => (
  <HoldFan>
    <HoldFan.Trigger class="mine" aria-label="Pine forest">
      Photo
    </HoldFan.Trigger>
    <HoldFan.Menu>
      <HoldFan.Item icon={<i />}>Delete</HoldFan.Item>
    </HoldFan.Menu>
  </HoldFan>
);

test("hold fan SSR: a named button that says it has a menu; the menu is not in the page", async () => {
  const html = await renderToString(() => menu());
  assert.match(html, /<button[^>]*type="button"/);
  assert.match(html, /class="hold-fan__trigger mine"/);
  assert.match(html, /aria-haspopup="menu"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-label="Pine forest"/);
  assert.match(html, /data-hold-trigger/);
  assert.match(html, /data-cm/);
  assert.match(html, /<button[^>]* id="[^"]+"/);
  assert.doesNotMatch(html, /role="menu"|Delete|data-hold-layer/);
});
