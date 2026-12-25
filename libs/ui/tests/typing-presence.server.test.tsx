// Server suite: `TypingPresence` with dots and with a message.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { TypingPresence } from "../src/components/typing-presence/index.ts";

const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");

test("typing presence SSR: dots with a spoken name", async () => {
  const html = plain(await renderToString(() => <TypingPresence class="mine" name="Mia" isTyping />));
  assert.match(html, /class="typing-presence mine"/);
  assert.match(html, / data-typing(=""|[ >])/);
  assert.match(html, /role="status"[^>]*aria-label="Mia is typing"/);
});

test("typing presence SSR: a message is only a message", async () => {
  const html = plain(await renderToString(() => <TypingPresence label="Noor schreibt">Bring the big pan!</TypingPresence>));
  assert.doesNotMatch(html, / data-typing(=""|[ >])/);
  assert.match(html, />Bring the big pan!<\/div>/);
  assert.match(html, /aria-label="Noor schreibt"/);
});
