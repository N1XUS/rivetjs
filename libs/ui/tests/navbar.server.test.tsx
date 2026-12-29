// Server-target suite of `Navbar`: links are there once and usable without a script, the links of a phone are shut or open as the app's
// signal says, and what the bar does on a scroll stands in the markup.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Navbar } from "../src/components/navbar/index.ts";

/** The opening tag of the first element with this attribute. */
const tagOf = (html: string, attribute: string): string => html.match(new RegExp(`<[a-z]+[^>]*${attribute}[^>]*>`))?.[0] ?? "";

const Fixture = (props: { menuOpen?: Signal<boolean> }) => (
  <Navbar menuOpen={props.menuOpen} whenScrolled="hide" height="4rem">
    <Navbar.Trigger />
    <Navbar.Brand>Acme</Navbar.Brand>
    <Navbar.Content>
      <Navbar.Item id="docs" href="/docs" isCurrent>
        Docs
      </Navbar.Item>
      <Navbar.Item id="action">Action</Navbar.Item>
    </Navbar.Content>
  </Navbar>
);

test("navbar SSR: header, links once, shut on a phone", async () => {
  const html = await renderToString(() => <Fixture />);
  const root = tagOf(html, "data-lone");
  assert.match(root, /--shell-bar: ?4rem/);
  assert.doesNotMatch(root, /data-phone-open/);
  const bar = tagOf(html, 'data-slot="navbar"');
  assert.match(bar, /^<header/);
  assert.match(bar, /data-when-scrolled="hide"/);
  assert.match(html, /<nav[^>]*aria-label="Main"/);
  assert.match(tagOf(html, 'id="docs"'), /^<a [^>]*href="\/docs"/);
  assert.match(tagOf(html, 'id="docs"'), /aria-current="page"/);
  assert.match(tagOf(html, 'id="action"'), /^<button/);
  assert.match(tagOf(html, "data-shell-trigger"), /aria-label="Menu"/);
  assert.equal(html.match(/href="\/docs"/g)?.length, 1);
});

test("navbar SSR: open on a phone when the app's signal says so", async () => {
  const html = await renderToString(() => <Fixture menuOpen={signal(true)} />);
  assert.match(tagOf(html, "data-lone"), /data-phone-open/);
});
