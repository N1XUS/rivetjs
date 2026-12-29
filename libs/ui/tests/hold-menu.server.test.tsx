// Server suite: `HoldMenu` at rest: the trigger, and nothing of the menu.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { HoldMenu } from "../src/components/hold-menu/index.ts";

const menu = () => (
  <HoldMenu>
    <HoldMenu.Trigger class="mine" aria-label="Pine forest">
      Photo
    </HoldMenu.Trigger>
    <HoldMenu.Menu>
      <HoldMenu.Item color="danger" isDismissing>
        Delete
      </HoldMenu.Item>
    </HoldMenu.Menu>
  </HoldMenu>
);

test("hold menu SSR: a named button that says it has a menu; the menu is not in the page", async () => {
  const html = await renderToString(() => menu());
  assert.match(html, /<button[^>]*type="button"/);
  assert.match(html, /class="hold-menu__trigger mine"/);
  assert.match(html, /aria-haspopup="menu"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-label="Pine forest"/);
  assert.match(html, /data-hold-trigger/);
  assert.match(html, /data-cm/);
  assert.match(html, /<button[^>]* id="[^"]+"/);
  assert.doesNotMatch(html, /role="menu"|Delete|data-hold-layer/);
});
