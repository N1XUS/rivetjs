// Server suite: `CollapsibleHeader` in both variants.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CollapsibleHeader } from "../src/components/collapsible-header/index.ts";

test("collapsible header SSR: large title by default, with a background and a part that folds", async () => {
  const html = await renderToString(() => (
    <CollapsibleHeader class="mine">
      <CollapsibleHeader.Title>Settings</CollapsibleHeader.Title>
      <CollapsibleHeader.Search>Search</CollapsibleHeader.Search>
      <CollapsibleHeader.Actions>Edit</CollapsibleHeader.Actions>
    </CollapsibleHeader>
  ));
  assert.match(html, /<header[^>]*class="collapsible-header collapsible-header--large-title mine"[^>]*data-collapsible-header/);
  assert.match(html, /class="collapsible-header__background"/);
  assert.match(html, /<h1[^>]*data-header-title[^>]*>Settings<\/h1>/);
  assert.match(html, /data-header-fold/);
  assert.match(html, /data-slot="collapsible-header-actions"[^>]*data-side="end"/);
});

test("collapsible header SSR: cover", async () => {
  const html = await renderToString(() => (
    <CollapsibleHeader variant="cover">
      <CollapsibleHeader.Cover>picture</CollapsibleHeader.Cover>
      <CollapsibleHeader.Avatar>face</CollapsibleHeader.Avatar>
      <CollapsibleHeader.Subtitle>By Ama</CollapsibleHeader.Subtitle>
    </CollapsibleHeader>
  ));
  assert.match(html, /collapsible-header--cover/);
  assert.match(html, /data-header-cover/);
  assert.match(html, /collapsible-header__picture[^>]*>picture/);
  assert.match(html, /<p[^>]*collapsible-header__subtitle/);
  assert.doesNotMatch(html, /collapsible-header__background/);
});
