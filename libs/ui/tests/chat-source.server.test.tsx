// `ChatSource` and `ChatSources` as the server sends them.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { ChatSource, ChatSources } from "../src/components/chat-source/index.ts";

test("chat-source SSR: url + document", async () => {
  const html = await renderToString(() => (
    <div>
      <ChatSource href="https://www.example.com/a" />
      <ChatSource href="https://rivet.dev" title="Rivet" faviconUrl="/f.png" />
      <ChatSource title="brief.pdf" />
    </div>
  ));
  assert.match(
    html,
    /<a[^>]*class="chat-source__trigger-link"[^>]*href="https:\/\/www.example.com\/a"|<a[^>]*href="https:\/\/www.example.com\/a"[^>]*chat-source__trigger-link/,
  );
  assert.match(html, /chat-source__title[^>]*>example.com</);
  assert.match(html, /chat-source__icon-fallback[^>]*>E</);
  assert.match(html, /<img[^>]*src="\/f.png"/);
  assert.match(html, /data-source-type="document"/);
  assert.match(html, /chat-source__document-icon/);
});

test("chat-sources SSR: group", async () => {
  const html = await renderToString(() => (
    <ChatSources>
      <ChatSources.Trigger>
        <ChatSources.Favicons sources={[{ href: "https://a.dev" }, { href: "https://b.dev" }]} />2 sources
      </ChatSources.Trigger>
      <ChatSources.Content>
        <ChatSources.List>
          <ChatSource href="https://a.dev" />
        </ChatSources.List>
      </ChatSources.Content>
    </ChatSources>
  ));
  assert.match(html, /chat-sources/);
  assert.match(html, /aria-expanded="false"/);
  assert.equal(html.match(/chat-sources__favicon\b/g)?.length, 2);
  assert.match(html, /chat-sources__list/);
});

test("chat-source SSR: initial badge is one whole upper-case character", async () => {
  const html = await renderToString(() => (
    <div>
      <ChatSource href="https://x.dev" title="😀 Smiles" />
      <ChatSource href="https://x.dev" title="ßeta notes" />
      <ChatSource href="https://x.dev" title="  rivet" />
      <ChatSource href="https://x.dev" title="" />
      <ChatSources.Favicons sources={[{ href: "https://a.dev", title: "𝒳 math" }]} />
    </div>
  ));
  const initials = [...html.matchAll(/chat-source__icon-fallback[^>]*>([^<]*)</g)].map((m) => m[1]);
  // `charAt(0)` split the surrogate pair (lone surrogate), "ß" upper-cased to two letters, leading space / "" left it blank.
  assert.deepEqual(initials, ["😀", "S", "R", "?", "𝒳"]);
});

test("chat-sources SSR: made of data", async () => {
  const sources = [{ href: "https://a.dev", title: "First" }, { href: "https://b.dev", title: "Second" }, { title: "notes.pdf" }];
  const html = await renderToString(() => <ChatSources sources={sources} labels={{ count: (count) => `${count} Quellen` }} />);
  assert.match(html, /3 Quellen/);
  assert.equal(html.match(/data-slot="chat-source"/g)?.length, 3);
  assert.equal(html.match(/chat-sources__favicon\b/g)?.length, 3);
  const own = await renderToString(() => (
    <ChatSources sources={sources}>
      <ChatSources.Content>
        <ChatSources.List>{(source, index) => <b>{`${index}:${source.title}`}</b>}</ChatSources.List>
      </ChatSources.Content>
    </ChatSources>
  ));
  assert.match(own, /<b>0:First<\/b><b>1:Second<\/b><b>2:notes.pdf<\/b>/);
});
