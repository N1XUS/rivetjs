// Server suite: `CopyButton` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CopyButton } from "../src/components/copy-button/index.ts";

test("copy button SSR: icon only", async () => {
  const html = await renderToString(() => <CopyButton text="npm i" aria-label="Copy command" class="mine" />);
  assert.match(html, /<button[^>]*class="[^"]*button--ghost[^"]*copy-button mine"/);
  assert.match(html, /button--icon-only/);
  assert.match(html, /aria-label="Copy command"/);
  assert.match(html, /role="status"[^>]*><\/span>|role="status"[^>]*><!--[^>]*--><!--[^>]*--><\/span>/);
  assert.doesNotMatch(html, /data-status|role="tooltip"/);
});

test("copy button SSR: label, size, variant; default name", async () => {
  const html = await renderToString(() => (
    <CopyButton text="x" size="lg" variant="secondary">
      Copy link
    </CopyButton>
  ));
  assert.match(html, /button--secondary/);
  assert.match(html, /button--lg/);
  assert.doesNotMatch(html, /button--icon-only/);
  assert.doesNotMatch(html, /<button[^>]*aria-label/);
  assert.match(html, /Copy link/);
  assert.match(await renderToString(() => <CopyButton text="x" />), /<button[^>]*aria-label="Copy"/);
});
