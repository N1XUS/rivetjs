// `ChatSource` and `ChatSources` in happy-dom: links, own parts, the list, the card under a finger.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { ChatSource, ChatSourceRoot, ChatSources, ChatSourcesRoot } = await import("../src/components/chat-source/index.ts");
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

test("chat-source: exports", () => {
  assert.equal(ChatSource, ChatSourceRoot);
  assert.equal(ChatSources, ChatSourcesRoot);
});

test("chat-source: preset + composable", () => {
  const r = render(() => (
    <div>
      <ChatSource href="https://docs.rivet.dev/x" description="Docs" />
      <ChatSource href="https://a.dev">
        <ChatSource.Trigger>
          <ChatSource.Icon>
            <b>i</b>
          </ChatSource.Icon>
          <ChatSource.Title>Custom</ChatSource.Title>
        </ChatSource.Trigger>
      </ChatSource>
    </div>
  ));
  const [first, second] = r.container.querySelectorAll("a");
  assert.equal(first!.getAttribute("target"), "_blank");
  assert.equal(first!.getAttribute("rel"), "noopener noreferrer");
  assert.equal(first!.querySelector(".chat-source__title")!.textContent, "docs.rivet.dev");
  assert.equal(second!.querySelector(".chat-source__title")!.textContent, "Custom");
  assert.equal(second!.querySelector(".chat-source__icon b")!.textContent, "i");
  r.unmount();
});

test("chat-sources: toggle", async () => {
  const r = render(() => (
    <ChatSources>
      <ChatSources.Trigger>1 source</ChatSources.Trigger>
      <ChatSources.Content>
        <ChatSources.List>
          <ChatSource href="https://a.dev" />
        </ChatSources.List>
      </ChatSources.Content>
    </ChatSources>
  ));
  const trigger = r.container.querySelector("[data-slot=chat-sources-trigger]") as HTMLElement;
  press(trigger);
  await flush();
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  r.unmount();
});

test("chat-source: two sources in one paragraph each preview their own source (URL source without description too)", async () => {
  const r = render(() => (
    <p>
      Popovers <ChatSource href="https://developer.mozilla.org/docs/Web/API/Popover_API" title="Popover API" description="Top layer content." /> and anchoring{" "}
      <ChatSource href="https://www.w3.org/TR/css-anchor-position-1/" />.
    </p>
  ));
  const [first, second] = r.container.querySelectorAll<HTMLElement>("a.chat-source__trigger, .chat-source__trigger a, a");
  const previewText = () => [...document.querySelectorAll("[data-slot=chat-source-preview]")].map((el) => el.textContent ?? "");
  const show = async (el: HTMLElement) => {
    document.dispatchEvent(new W.KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    el.focus();
    await new Promise((res) => setTimeout(res, 50));
  };
  await show(first!);
  assert.deepEqual(
    previewText().filter((t) => t.includes("Popover API")),
    previewText(),
  );
  assert.match(previewText().join(), /Top layer content\./);
  first!.blur();
  await flush();
  await show(second!);
  const texts = previewText();
  assert.equal(texts.length, 1);
  assert.match(texts[0]!, /www\.w3\.org/);
  assert.match(texts[0]!, /css-anchor-position-1/);
  r.unmount();
});

test("chat-sources favicons: follow a live sources list; initials are whole characters", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const sources = signal<{ href?: string; title?: string }[]>([{ title: "Alpha" }]);
  const { container, unmount } = render(() => <ChatSources.Favicons sources={sources()} max={3} />);
  await flush();
  const count = () => container.querySelectorAll("[data-slot=chat-sources-favicons] > *").length;
  assert.equal(count(), 1);
  sources.set([{ title: "Alpha" }, { title: "𝐁eta" }, { title: " gamma", href: "https://x.test" }, { title: "Delta" }]);
  await flush();
  assert.equal(count(), 3, "a streamed source shows up (max 3)");
  const initials = [...container.querySelectorAll("[data-slot=chat-sources-favicons] > *")].map((n) => n.textContent);
  assert.deepEqual(initials, ["A", "𝐁", "G"], "no lone surrogate, no blank initial");
  unmount();
});

test("chat-source: a finger shows the card first and follows the link with the next tap", async () => {
  const taps: string[] = [];
  const r = render(() => (
    <p>
      <ChatSource href="https://a.dev" title="Alpha" description="About alpha." />
      <ChatSource href="https://b.dev">
        <ChatSource.Trigger onClick={() => taps.push("own")}>Beta</ChatSource.Trigger>
      </ChatSource>
      <button type="button">Elsewhere</button>
    </p>
  ));
  const [alpha, beta] = r.container.querySelectorAll<HTMLElement>("a");
  const cards = () => [...document.querySelectorAll("[data-slot=chat-source-preview]")].map((card) => card.textContent ?? "");
  /** Whether the browser would go to the page. */
  const tap = async (target: Element): Promise<boolean> => {
    const o = { bubbles: true, cancelable: true, pointerId: 2, pointerType: "touch", button: 0, isPrimary: true };
    target.dispatchEvent(new W.PointerEvent("pointerdown", o));
    target.dispatchEvent(new W.PointerEvent("pointerup", o));
    const goes = target.dispatchEvent(new W.PointerEvent("click", { ...o, detail: 1 } as PointerEventInit));
    await flush();
    return goes;
  };
  assert.equal(await tap(alpha!), false);
  assert.match(cards().join(), /About alpha/);
  assert.equal(await tap(alpha!), true);
  await tap(alpha!);
  assert.match(cards().join(), /About alpha/);
  await tap(r.container.querySelector("button")!);
  await new Promise((done) => setTimeout(done, 300));
  assert.deepEqual(cards(), []);
  assert.equal(await tap(beta!), true, "no card, no first tap");
  assert.deepEqual(taps, ["own"]);
  r.unmount();
});

test("chat-sources: made of data, live", async () => {
  const { signal } = await import("@rivetjs/reactivity");
  const sources = signal([{ href: "https://a.dev", title: "Alpha" }]);
  const r = render(() => <ChatSources sources={sources()} />);
  const line = () => r.container.querySelector("[data-slot=chat-sources-trigger]")!.textContent;
  assert.match(line()!, /1 source/);
  sources.set([...sources(), { href: "https://b.dev", title: "Beta" }]);
  await flush();
  assert.match(line()!, /2 sources/);
  assert.equal(r.container.querySelectorAll("[data-slot=chat-source]").length, 2);
  r.unmount();
});
