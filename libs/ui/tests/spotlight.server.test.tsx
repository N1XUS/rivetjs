// Server-target suite: Spotlight is an empty, hidden layer until the pointer comes.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Spotlight } from "../src/components/spotlight/index.ts";

test("spotlight SSR: decorative layer; options do not leak into the markup", async () => {
  const html = await renderToString(() => <Spotlight id="s" class="own" palette="ocean" size={2} intensity={0.3} look="pixel" />);
  assert.match(html, /class="effect spotlight own"/);
  assert.match(html, /id="s"/);
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html, /canvas|palette|intensity|\ssize=|\slook=/);
});
