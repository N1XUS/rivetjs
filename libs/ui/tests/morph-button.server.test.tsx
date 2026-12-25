// Server suite: `MorphButton` in each of its statuses and both looks, complete before any script.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { MorphButton, morphButtonVariants } from "../src/components/morph-button/index.ts";
import type { MorphButtonStatus } from "../src/components/morph-button/index.ts";

const tagOf = (html: string, part: string) => html.match(new RegExp(`<[a-z]+[^>]*data-morph-${part}[^>]*>`))?.[0] ?? "";
const textOf = (html: string, part: string) =>
  (html.match(new RegExp(`data-morph-${part}[^>]*>([^<]*(?:<!--[^>]*-->[^<]*)*)<`))?.[1] ?? "").replace(/<!--.*?-->/g, "").trim();
const statusOf = (html: string) =>
  html
    .match(/role="status"[^>]*>([^<]*(?:<!--[^>]*-->[^<]*)*)</)![1]!
    .replace(/<!--.*?-->/g, "")
    .trim();

const render = (defaultStatus: MorphButtonStatus, look: "bar" | "word" = "bar") =>
  renderToString(() => (
    <MorphButton
      defaultStatus={defaultStatus}
      thumbnail={look === "bar" ? "/dune.jpg" : undefined}
      pendingLabel="Sending"
      doneLabel="Sent"
      cardLabel="Sent to Maya"
      error="No connection"
      card={() => <MorphButton.Close>Undo</MorphButton.Close>}
    >
      Send photo
    </MorphButton>
  ));

test("morph button SSR: a button with its picture, once", async () => {
  const html = await render("idle");
  assert.match(html, /class="morph-button morph-button--align-center morph-button--side-center"[^>]*data-status="idle"/);
  assert.match(html, /data-look="bar"/);
  assert.match(tagOf(html, "press"), /^<button[^>]*type="button"/);
  assert.doesNotMatch(tagOf(html, "press"), /aria-label|disabled/);
  assert.equal(html.match(/<img src="\/dune.jpg" alt=""/g)!.length, 1);
  assert.equal(html.match(/Send photo/g)!.length, 1);
  assert.match(tagOf(html, "card"), /role="group"/);
  assert.match(tagOf(html, "card"), /aria-label="Sent to Maya"/);
  assert.match(html, />Undo</);
  assert.equal(statusOf(html), "");
  assert.doesNotMatch(html, /data-moving|data-leaving/);
});

test("morph button SSR: every status, both looks", async () => {
  const words = { idle: "", pending: "Sending", failed: "Try again", done: "Sent", card: "" };
  const said = { idle: "", pending: "Sending", failed: "No connection", done: "Sent", card: "Sent to Maya" };
  for (const look of ["bar", "word"] as const)
    for (const status of ["idle", "pending", "failed", "done", "card"] as const) {
      const html = await render(status, look);
      assert.match(html, new RegExp(`data-status="${status}"`), status);
      assert.equal(textOf(html, 'word=""'), look === "bar" && status === "done" ? "" : words[status], `${look} ${status}`);
      assert.equal(statusOf(html), said[status], `${look} ${status}`);
      const press = tagOf(html, "press");
      assert.equal(/aria-disabled="true"/.test(press), status === "pending" || status === "done");
      assert.equal(/aria-describedby/.test(press), status === "failed");
      if (status !== "idle") assert.match(press, /aria-label="/);
      assert.equal(textOf(html, "error"), status === "failed" ? "No connection" : "");
      if (look === "word") assert.equal(tagOf(html, "loader").match(/data-loader-line="(\w+)"/)?.[1], { pending: "spin", done: "check" }[status as string]);
      else assert.equal(tagOf(html, "loader"), "");
    }
});

test("morph button SSR: progress as a value and unknown", async () => {
  const known = await renderToString(() => (
    <MorphButton status="pending" progress={42.4}>
      Send
    </MorphButton>
  ));
  assert.match(known, /role="progressbar"/);
  assert.match(known, /aria-valuenow="42"/);
  assert.match(known, />42%</);
  assert.match(known, /--morph-button-progress:\s*0\.424/);
  assert.doesNotMatch(known, /data-unknown/);
  const unknown = await renderToString(() => (
    <MorphButton status="pending" thumbnail="/dune.jpg">
      Send
    </MorphButton>
  ));
  assert.match(unknown, /data-unknown/);
  assert.doesNotMatch(unknown, /aria-valuenow|%</);
  const word = await renderToString(() => <MorphButton status="pending">Send</MorphButton>);
  assert.match(word, /data-look="word"/);
  assert.doesNotMatch(word, /role="progressbar"/);
});

test("morph button SSR: disabled, own words, variants", async () => {
  const html = await renderToString(() => <MorphButton isDisabled>Send</MorphButton>);
  assert.match(tagOf(html, "press"), / disabled/);
  const words = await renderToString(() => (
    <MorphButton defaultStatus="failed" failedLabel="Ще раз" error={(reason) => `Код ${reason ?? "невідомий"}`} errorSide="end">
      Зберегти
    </MorphButton>
  ));
  assert.match(words, /data-error-side="end"/);
  assert.equal(textOf(words, "error"), "Код невідомий");
  assert.match(tagOf(words, "press"), /aria-label="Ще раз"/);
  assert.equal(morphButtonVariants({ align: "end", side: "top" }).base(), "morph-button morph-button--align-end morph-button--side-top");
});
