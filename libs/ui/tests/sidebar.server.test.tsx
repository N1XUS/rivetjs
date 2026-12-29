// Server-target suite of `Sidebar`: the page one is on, pages of a tree and the stack of menus are complete before a script runs, no
// menu is written twice for a phone, and rows without a script are links.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AppLayout, Sidebar } from "../index.ts";

/** The opening tag of the element with this id. */
const tagOf = (html: string, id: string): string => html.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`))?.[0] ?? "";

const Fixture = (props: { defaultOpen?: boolean }) => (
  <AppLayout defaultOpen={props.defaultOpen} side="right">
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.GroupLabel>Platform</Sidebar.GroupLabel>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="play" href="/play" isCurrent size="sm" variant="outline">
                Playground
              </Sidebar.MenuButton>
              <Sidebar.MenuBadge>3</Sidebar.MenuBadge>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem id="tree" defaultExpanded>
              <Sidebar.MenuTrigger id="tree-row">Models</Sidebar.MenuTrigger>
              <Sidebar.MenuSub>
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton href="/atlas">Atlas</Sidebar.MenuSubButton>
                </Sidebar.MenuSubItem>
              </Sidebar.MenuSub>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Group>
        <Sidebar.Pages defaultValue="a">
          <Sidebar.Page id="page-a" value="a">
            A
          </Sidebar.Page>
          <Sidebar.Page id="page-b" value="b">
            B
          </Sidebar.Page>
        </Sidebar.Pages>
      </Sidebar.Content>
    </Sidebar>
    <AppLayout.Page>
      <Sidebar.Trigger id="trigger" />
    </AppLayout.Page>
  </AppLayout>
);

test("sidebar SSR: rows, the page one is on, open pages of a tree, one menu of the stack", async () => {
  const html = await renderToString(() => <Fixture />);
  assert.match(html, /<nav[^>]*aria-label="Main"/);
  assert.match(tagOf(html, "play"), /^<a [^>]*href="\/play"/);
  assert.match(tagOf(html, "play"), /aria-current="page"/);
  assert.match(tagOf(html, "play"), /data-size="sm"/);
  assert.match(tagOf(html, "tree"), /data-open/);
  assert.match(tagOf(html, "tree-row"), /aria-expanded="true"/);
  assert.doesNotMatch(tagOf(html, "page-a"), /hidden/);
  assert.match(tagOf(html, "page-b"), /hidden/);
  assert.match(tagOf(html, "trigger"), /aria-label="Menu"/);
  assert.equal(html.match(/>Playground</g)?.length, 1, "written once for window and phone");
  assert.doesNotMatch(html, /role="dialog"/);
});

test("sidebar SSR: a shut menu keeps its names in the page", async () => {
  const html = await renderToString(() => <Fixture defaultOpen={false} />);
  assert.doesNotMatch(html.match(/<div[^>]*data-slot="app-layout"[^>]*>/)![0], /data-open/);
  assert.match(html, />Playground</);
});
