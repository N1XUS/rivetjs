// DOM suite: `BarList` keeps its rows when the order changes, adds and drops rows, moves them with FLIP.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { BarList, BarListItem } = await import("../src/components/bar-list/index.ts");

afterEach(() => vi.restoreAllMocks());

const texts = (root: ParentNode) => [...root.querySelectorAll("li")].map((row) => row.textContent);

test("bar list: a new order moves the same rows; rows come and go", async () => {
  const items = signal([
    { label: "Home", value: 30 },
    { label: "Docs", value: 20 },
    { label: "Blog", value: 10 },
  ]);
  const r = render(() => <BarList items={items()} isAnimated={false} />);
  await flush();
  assert.deepEqual(texts(r.container), ["Home30", "Docs20", "Blog10"]);
  const docs = r.container.querySelectorAll("li")[1];
  items.set([
    { label: "Home", value: 5 },
    { label: "Docs", value: 50 },
    { label: "Jobs", value: 25 },
  ]);
  await flush();
  assert.deepEqual(texts(r.container), ["Docs50", "Jobs25", "Home5"]);
  assert.equal(r.container.querySelector("li") === docs, true);
  const bars = [...r.container.querySelectorAll<HTMLElement>("[data-slot=bar-list-bar]")].map((bar) => bar.style.getPropertyValue("--bar-list-share"));
  assert.deepEqual(bars, ["1", "0.5", "0.1"]);
  assert.equal(r.container.querySelector("ol")!.getAttribute("data-count"), "3");
  r.unmount();
});

test("bar list: rows start from their old place and end without inline styles", async () => {
  const items = signal([
    { label: "A", value: 2 },
    { label: "B", value: 1 },
  ]);
  const r = render(() => <BarList items={items()} />);
  document.body.append(r.container);
  await flush();
  const list = r.container.querySelector("ol")!;
  // Layout by position in the list: 40 px a row.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const at = this.parentElement === list ? [...list.children].indexOf(this) : 0;
    return { left: 0, right: 100, top: at * 40, bottom: at * 40 + 36, width: 100, height: 36, x: 0, y: at * 40 } as DOMRect;
  });
  items.set([
    { label: "A", value: 1 },
    { label: "B", value: 2 },
  ]);
  await flush();
  const [first, second] = list.children as unknown as HTMLElement[];
  assert.equal(first!.textContent, "B2");
  assert.match(first!.style.transform, /translate\(0px, (40|3\d(\.\d+)?)px\)/);
  assert.match(second!.style.transform, /translate\(0px, -(40|3\d(\.\d+)?)px\)/);
  await vi.waitFor(() => assert.equal(first!.style.transform, ""), { timeout: 3000 });
  r.unmount();
});

test("bar list: own values", async () => {
  const items = signal([{ label: "A", value: 2 }]);
  const r = render(() => <BarList items={items()} renderValue={(item) => <b>{item().value} visits</b>} />);
  await flush();
  assert.equal(r.container.querySelector("b")!.textContent, "2 visits");
  items.set([{ label: "A", value: 3 }]);
  await flush();
  assert.equal(r.container.querySelector("b")!.textContent, "3 visits");
  assert.equal(BarList.Item, BarListItem);
  r.unmount();
});
