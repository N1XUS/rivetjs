// Server suite: `UndoBar` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { UndoBar } from "../src/components/undo-bar/index.ts";

const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");
const Row = (props: { isDeleted?: boolean }) => (
  <UndoBar class="mine" id="photos" isDeleted={props.isDeleted} labels={{ deleted: "Removed", undo: "Keep" }} announcement="Photos removed">
    <UndoBar.Content>
      Photos
      <UndoBar.Trigger aria-label="Remove photos" />
    </UndoBar.Content>
  </UndoBar>
);

test("undo bar SSR: the row with its button, a named bar that waits, a silent status", async () => {
  const html = plain(await renderToString(() => <Row />));
  assert.match(html, /class="undo-bar mine"/);
  assert.match(html, /data-state="idle"/);
  assert.match(html, /<button[^>]*aria-label="Remove photos"/);
  assert.match(html, /role="group"[^>]*aria-label="Photos removed"/);
  assert.match(html, />Removed<\/span>/);
  assert.match(html, /<button[^>]*data-undo-button[^>]*>Keep<\/button>/);
  assert.match(html, /role="status"[^>]*><\/div>/);
});

test("undo bar SSR: a row that is deleted already is not shown", async () => {
  assert.match(plain(await renderToString(() => <Row isDeleted />)), /data-state="gone"/);
});
