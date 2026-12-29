// `ChatSource` and `ChatSources` in happy-dom: a list that grows while it is open, taps, and icons on their way.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
let isStill = false;
globalThis.matchMedia = ((media: string) => ({
  media,
  matches: isStill && /reduce/.test(media),
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChatSource, ChatSources } = await import("../src/components/chat-source/index.ts");
const { attachSourcesMotion } = await import("../src/components/chat-source/sources-motion.ts");

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const W = window as unknown as { PointerEvent: typeof PointerEvent };
/** A press of a finger. Tells whether the browser would go on with it. */
const tap = async (target: Element, type = "touch"): Promise<boolean> => {
  const o = { bubbles: true, cancelable: true, pointerId: 2, pointerType: type, button: 0, isPrimary: true };
  target.dispatchEvent(new W.PointerEvent("pointerdown", o));
  target.dispatchEvent(new W.PointerEvent("pointerup", o));
  const goes = target.dispatchEvent(new W.PointerEvent("click", { ...o, detail: 1 } as PointerEventInit));
  await wait();
  return goes;
};
const cards = () => [...document.querySelectorAll("[data-slot=chat-source-preview]")];

test("chat-sources: sources that arrive while the list is open leave line, panel and the icon stack in place", async () => {
  const sources = signal<{ href?: string; title?: string; faviconUrl?: string }[]>([{ href: "https://a.dev", title: "Alpha" }]);
  const { container, unmount } = render(() => <ChatSources sources={sources()} labels={{ count: (count) => `${count} pages` }} defaultExpanded />);
  document.body.append(container);
  const names = ["trigger", "content", "list", "favicons"].map((name) => `[data-slot=chat-sources-${name}]`);
  const before = names.map((name) => container.querySelector(name));
  for (let i = 2; i <= 6; i++) {
    sources.set([...sources(), { href: `https://${i}.dev`, faviconUrl: i === 3 ? "/3.png" : undefined }]);
    await wait();
    assert.equal(container.querySelectorAll("[data-slot=chat-source]").length, i);
    assert.equal(container.querySelectorAll("[data-slot=chat-sources-favicons] > *").length, Math.min(4, i));
  }
  assert.match(before[0]!.textContent!, /6 pages/);
  assert.equal(container.querySelector("[data-slot=chat-sources-favicons] > img")!.getAttribute("src"), "/3.png");
  assert.equal(before[0]!.getAttribute("aria-expanded"), "true");
  names.forEach((name, i) => assert.ok(container.querySelector(name) === before[i], `${name} is the same element`));
  unmount();
  (container as HTMLElement).remove();
});

test("chat-sources: a function draws each source with its place, own pills stand without data", async () => {
  const sources = signal([{ title: "A" }, { title: "B" }]);
  const { container, unmount } = render(() => (
    <>
      <ChatSources sources={sources()} defaultExpanded>
        <ChatSources.Content>
          <ChatSources.List>{(source, index) => <b>{`${index}${source.title}`}</b>}</ChatSources.List>
        </ChatSources.Content>
      </ChatSources>
      <ChatSources.List>
        <i>own</i>
      </ChatSources.List>
    </>
  ));
  const texts = () => [...container.querySelectorAll("[data-slot=chat-sources-list]")].map((list) => list.textContent);
  assert.deepEqual(texts(), ["0A1B", "own"]);
  sources.set([...sources(), { title: "C" }]);
  await wait();
  assert.deepEqual(texts(), ["0A1B2C", "own"]);
  unmount();
});

test("chat-source: a mouse never opens by a press, a prevented tap opens nothing, a tap on the card keeps it", async () => {
  const downs: string[] = [];
  const { container, unmount } = render(() => (
    <p>
      <ChatSource href="https://a.dev" title="Alpha" description="About alpha." />
      <ChatSource href="https://b.dev" enablePreview>
        <ChatSource.Trigger onPointerDown={(event) => downs.push(event.pointerType)} onClick={(event) => event.preventDefault()} />
        <ChatSource.Preview>Own card</ChatSource.Preview>
      </ChatSource>
      <ChatSource title="Notes" description="Written by hand." />
    </p>
  ));
  document.body.append(container);
  const [alpha, beta, notes] = container.querySelectorAll<HTMLElement>("[data-slot=chat-source-trigger-link]");
  assert.equal(await tap(alpha!, "mouse"), true);
  assert.equal(cards().length, 0);
  assert.equal(await tap(beta!), false);
  assert.deepEqual(downs, ["touch"]);
  assert.equal(cards().length, 0);
  assert.equal(notes!.tagName, "SPAN");
  assert.equal(await tap(notes!), false);
  assert.match(cards()[0]!.textContent!, /DocumentNotesWritten by hand\./);
  cards()[0]!.dispatchEvent(new W.PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  await wait(300);
  assert.equal(cards().length, 1);
  document.body.dispatchEvent(new W.PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  await wait(300);
  assert.equal(cards().length, 0);
  unmount();
  (container as HTMLElement).remove();
});

/** A list as the component draws it, every element at a place of its own. */
const drawList = (count: number) => {
  const host = document.createElement("div");
  const icons = Array.from({ length: count }, () => "<i></i>").join("");
  const pill = '<a data-slot="chat-source-trigger-link"><i data-slot="chat-source-icon"></i><b></b></a>';
  host.innerHTML = `<div><button data-slot="chat-sources-trigger"><u data-slot="disclosure-indicator"></u></button><span data-slot="chat-sources-favicons">${icons}</span><div data-slot="chat-sources-list">${pill.repeat(count)}</div></div>`;
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  /** Fades of pills and titles. The springs of the icons are not in here. */
  const animations: { isCancelled: boolean }[] = [];
  root.querySelectorAll<HTMLElement>("*").forEach((element, i) => {
    element.getBoundingClientRect = () => ({ left: i * 10, top: i * 7, width: 16, height: 16 }) as DOMRect;
    element.animate = ((_frames: unknown, timing: KeyframeAnimationOptions) => {
      const own = { isCancelled: false, cancel: () => void (own.isCancelled = true) };
      if (timing.pseudoElement || timing.fill === "backwards") animations.push(own);
      return own;
    }) as never;
  });
  const moved = () => [...root.querySelectorAll<HTMLElement>("*")].filter((element) => element.style.getPropertyValue("translate")).length;
  return { root, animations, moved, end: () => host.remove() };
};

test("sources motion: turned round halfway, switched off halfway and ended halfway, nothing stays out of place", async () => {
  const { root, animations, moved, end } = drawList(3);
  let isEnabled = true;
  const stop = attachSourcesMotion(root, () => isEnabled);
  root.setAttribute("data-expanded", "");
  await wait(5);
  assert.equal(root.getAttribute("data-flying"), "out");
  assert.equal(root.hasAttribute("data-measure"), false);
  assert.equal(moved(), 2, "the first one goes, two wait at their old places");
  assert.equal(animations.length, 6, "one for each pill, one for each title");

  root.removeAttribute("data-expanded");
  await wait(5);
  assert.equal(root.getAttribute("data-flying"), "home");
  assert.ok(animations.every(({ isCancelled }) => isCancelled));
  assert.equal(moved(), 2, "the last one goes first");

  isEnabled = false;
  root.setAttribute("data-expanded", "");
  await wait();
  assert.equal(root.hasAttribute("data-flying"), false);
  assert.equal(moved(), 0);

  isEnabled = true;
  root.removeAttribute("data-expanded");
  await wait();
  assert.equal(root.getAttribute("data-flying"), "home");
  stop();
  assert.equal(root.hasAttribute("data-flying"), false);
  assert.equal(moved(), 0);
  root.setAttribute("data-expanded", "");
  await wait(150);
  assert.equal(moved(), 0, "no icon starts after the end");
  end();
});

test("sources motion: without motion the list only opens; an icon that has none in the list stays", async () => {
  const { root, moved, animations, end } = drawList(2);
  root.querySelector("[data-slot=chat-source-icon]")!.remove();
  const stop = attachSourcesMotion(root, () => true);
  isStill = true;
  root.setAttribute("data-expanded", "");
  await wait();
  assert.equal(root.hasAttribute("data-flying"), false);
  assert.equal(animations.length, 0);
  isStill = false;
  root.removeAttribute("data-expanded");
  await wait();
  assert.equal(root.getAttribute("data-flying"), "home");
  await wait(1200);
  assert.equal(moved(), 0);
  stop();
  end();
});
