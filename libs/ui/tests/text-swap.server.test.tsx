// Server suite: `TextSwap` prints its text.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { TextSwap } from "../src/components/text-swap/index.ts";

const textOf = (html: string) => html.replace(/<[^>]*>/g, "");

test("text swap SSR: plain text, class and attributes", async () => {
  const count = signal(3);
  const html = await renderToString(() => (
    <TextSwap class="mine" id="t" animation="letters">
      {count()} files
    </TextSwap>
  ));
  assert.match(html, /<span[^>]*id="t"[^>]*class="swap-text mine"/);
  assert.equal(textOf(html), "3 files");
  assert.doesNotMatch(html, /data-text-stage|data-empty/);
  assert.match(await renderToString(() => <TextSwap>{""}</TextSwap>), /data-empty="true"/);
});
