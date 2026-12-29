// DOM-target suite (happy-dom): `ChatListView` (Rivet-authored; feature set inspired by HeroUI Pro's public ChatListView
// docs): exports, link / button items, reactive `isCurrent` (accessor) → `data-current` + `aria-current`, press.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChatListView, ChatListViewRoot } = await import("../src/components/chat-list-view/index.ts");
const W = window as unknown as {
  PointerEvent: typeof PointerEvent;
  MouseEvent: typeof MouseEvent;
  KeyboardEvent: typeof KeyboardEvent;
  Event: typeof Event;
  InputEvent: typeof InputEvent;
};
const press = (el: Element) => {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const flush = () => new Promise((r) => setTimeout(r, 20));

test("chat-list-view: exports", () => {
  assert.equal(ChatListView, ChatListViewRoot);
});

test("chat-list-view: current item follows a signal", async () => {
  const current = signal("a");
  const r = render(() => (
    <ChatListView aria-label="History">
      <ChatListView.Item isCurrent={() => current() === "a"} onPress={() => current.set("a")}>
        <ChatListView.Title>A</ChatListView.Title>
      </ChatListView.Item>
      <ChatListView.Item isCurrent={() => current() === "b"} onPress={() => current.set("b")}>
        <ChatListView.Title>B</ChatListView.Title>
      </ChatListView.Item>
    </ChatListView>
  ));
  const [a, b] = r.container.querySelectorAll("button");
  assert.equal(a!.getAttribute("data-current"), "true");
  assert.equal(a!.getAttribute("aria-current"), "true");
  assert.equal(b!.getAttribute("data-current"), null);
  press(b!);
  await flush();
  assert.equal(b!.getAttribute("data-current"), "true");
  assert.equal(a!.getAttribute("data-current"), null);
  r.unmount();
});

test("chat-list-view: a link says page, a fixed flag needs no function, every part has its slot", () => {
  const r = render(() => (
    <ChatListView aria-label="History" variant="compact">
      <ChatListView.Section>Today</ChatListView.Section>
      <ChatListView.Item href="/a" isCurrent>
        <ChatListView.Icon>i</ChatListView.Icon>
        <ChatListView.ItemContent>
          <ChatListView.Title class="mine">A</ChatListView.Title>
          <ChatListView.Preview>Text</ChatListView.Preview>
        </ChatListView.ItemContent>
        <ChatListView.Meta>2 min</ChatListView.Meta>
      </ChatListView.Item>
      <ChatListView.Item href="/b">B</ChatListView.Item>
    </ChatListView>
  ));
  const [a, b] = r.container.querySelectorAll("a");
  assert.equal(a!.getAttribute("aria-current"), "page");
  assert.equal(a!.getAttribute("data-current"), "true");
  assert.equal(b!.getAttribute("aria-current"), null);
  assert.equal(b!.getAttribute("data-current"), null);
  assert.equal(r.container.querySelector("[data-slot=chat-list-view]")!.getAttribute("data-variant"), "compact");
  assert.match(r.container.querySelector("[data-slot=chat-list-view-title]")!.className, /chat-list-view__title mine/);
  for (const part of ["section", "icon", "preview", "meta"]) assert.ok(r.container.querySelector(`[data-slot=chat-list-view-${part}]`), part);
  r.unmount();
});

test("chat-list-view: isCurrent as a function moves the mark from one link to the other", async () => {
  const current = signal("a");
  const r = render(() => (
    <ChatListView aria-label="History">
      <ChatListView.Item href="/a" isCurrent={() => current() === "a"}>
        A
      </ChatListView.Item>
      <ChatListView.Item href="/b" isCurrent={() => current() === "b"} class="mine">
        B
      </ChatListView.Item>
    </ChatListView>
  ));
  const [a, b] = r.container.querySelectorAll("a");
  assert.equal(a!.getAttribute("aria-current"), "page");
  current.set("b");
  await flush();
  assert.equal(a!.getAttribute("aria-current"), null);
  assert.equal(b!.getAttribute("aria-current"), "page");
  assert.match(b!.className, /chat-list-view__item mine/);
  r.unmount();
});
