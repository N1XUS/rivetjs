// Server suite: `ActionButton` in each status, complete before any script.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { ActionButton, actionButtonVariants } from "../src/components/action-button/index.ts";
import type { ActionButtonStatus } from "../src/components/action-button/index.ts";

const render = (status?: ActionButtonStatus) =>
  renderToString(() => (
    <ActionButton status={status} pendingLabel="Saving" doneLabel="Saved" variant="danger">
      Save
    </ActionButton>
  ));
const wordOf = (html: string) =>
  html
    .match(/data-slot="text-swap"[^>]*>([^<]*(?:<!--[^>]*-->[^<]*)*)</)![1]!
    .replace(/<!--.*?-->/g, "")
    .trim();

test("action button SSR: every status", async () => {
  for (const [status, word, line] of [
    [undefined, "Save", ""],
    ["idle", "Save", ""],
    ["pending", "Saving", "spin"],
    ["done", "Saved", "check"],
    ["failed", "Try again", ""],
  ] as const) {
    const html = await render(status);
    const button = html.match(/<button[^>]*>/)![0];
    assert.equal(wordOf(html), word);
    assert.match(button, /class="button[^"]*button--danger[^"]*action-button"/);
    assert.match(button, new RegExp(`data-status="${status ?? "idle"}"`));
    assert.equal(/aria-disabled="true"/.test(button), status === "pending" || status === "done");
    assert.equal(html.match(/data-loader-line="([a-z]*)"/)?.[1] ?? "", line);
  }
});

test("action button: class names", () => {
  assert.equal(actionButtonVariants().base(), "action-button");
});
