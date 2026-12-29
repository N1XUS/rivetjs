// Server-target suite of `AppLayout` and `Aside`: the first picture is complete before a script runs. State of both panels from the
// cookies of the last visit, their widths, the look, what scrolls, ARIA of the edges; panels over the page of a phone are shut.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AppLayout, Aside, Navbar, Sidebar, rememberedLayout } from "../index.ts";

const Menu = (props: { resizable?: boolean }) => (
  <Sidebar resizable={props.resizable} minWidth={200} maxWidth={400}>
    <Sidebar.Content>nav</Sidebar.Content>
  </Sidebar>
);

/** The opening tag of the first element with this attribute. */
const tagOf = (html: string, attribute: string): string => html.match(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`))?.[0] ?? "";
const rootOf = (html: string): string => tagOf(html, 'data-slot="app-layout"');

test("app-layout SSR: parts, look and open panels", async () => {
  const html = await renderToString(() => (
    <AppLayout id="L" variant="cards" side="right" class="own">
      <Navbar>
        <Sidebar.Trigger />
        <Aside.Trigger />
      </Navbar>
      <Menu />
      <AppLayout.Page>
        <p>main</p>
      </AppLayout.Page>
      <Aside>aside</Aside>
    </AppLayout>
  ));
  const root = rootOf(html);
  for (const attr of ['id="L"', 'data-variant="cards"', 'data-side="right"', 'data-collapsible="icon"', 'data-scroll="page"', "data-open", "data-aside"])
    assert.ok(root.includes(attr), attr);
  assert.match(root, /class="[^"]*\bown\b/);
  assert.doesNotMatch(root, /data-phone/);
  assert.match(html, /<main[^>]*><p>main<\/p><\/main>/);
  assert.match(tagOf(html, "data-shell-aside"), /^<aside[^>]*aria-label="Details"/);
  assert.match(tagOf(html, 'data-shell-trigger="menu"'), /aria-label="Menu"/);
  assert.doesNotMatch(html, /\sinert/, "nothing is out of reach before a script runs");
});

test("app-layout SSR: the first picture is as the last visit left it", async () => {
  const cookies = "sidebar_state=false; aside_state=false; sidebar_width=310; aside_width=290";
  const html = await renderToString(() => (
    <AppLayout {...rememberedLayout(cookies)}>
      <Menu />
      <Aside>aside</Aside>
    </AppLayout>
  ));
  const root = rootOf(html);
  assert.doesNotMatch(root, /data-open|data-aside/);
  assert.match(root, /--shell-menu-width: ?310px/);
  assert.match(root, /--shell-aside-width: ?290px/);
});

test("app-layout SSR: a value, a signal and an accessor shut the menu alike", async () => {
  const shut = signal(false);
  for (const open of [false, shut, () => shut()]) {
    const html = await renderToString(() => (
      <AppLayout open={open}>
        <Menu />
      </AppLayout>
    ));
    assert.doesNotMatch(rootOf(html), /data-open/);
  }
});

test("app-layout SSR: the edges tell a screen reader their limits and the width they have", async () => {
  const html = await renderToString(() => (
    <AppLayout menuWidth={310}>
      <Menu resizable />
      <Aside resizable>aside</Aside>
    </AppLayout>
  ));
  const menu = tagOf(html, 'data-shell-edge="menu"');
  for (const attr of ['role="separator"', 'aria-label="Resize menu"', 'aria-valuemin="200"', 'aria-valuemax="400"', 'aria-valuenow="310"'])
    assert.ok(menu.includes(attr), `${attr} in ${menu}`);
  assert.match(tagOf(html, 'data-shell-edge="aside"'), /aria-label="Resize details panel"/);
});

test("app-layout SSR: contained keeps the class of the app and leaves no attribute of its own name", async () => {
  const html = await renderToString(() => (
    <AppLayout contained class="h-[760px]">
      <Menu />
    </AppLayout>
  ));
  const root = rootOf(html);
  assert.match(root, /data-scroll="contained"/);
  assert.match(root, /h-\[760px\]/);
  assert.doesNotMatch(root, / contained[= >]/);
});

test("app-layout SSR: a page that scrolls by itself, and the name of the page in the bar", async () => {
  const html = await renderToString(() => (
    <AppLayout scrollMode="content">
      <Navbar>
        <AppLayout.Title>Orders</AppLayout.Title>
      </Navbar>
    </AppLayout>
  ));
  assert.match(rootOf(html), /data-scroll="content"/);
  assert.match(tagOf(html, 'data-slot="app-layout-title"'), /aria-hidden="true"/);
});
