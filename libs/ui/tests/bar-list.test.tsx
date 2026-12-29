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

test("bar list: a row draws itself with a badge, the others as they were; the order still moves the same rows", async () => {
  const items = signal([
    { label: "Home", value: 30 },
    { label: "Docs", value: 20 },
  ]);
  const { container, unmount } = render(() => (
    <BarList items={items()}>
      {(item, index) => <BarList.Item value={item().value} label={index() === 0 ? <b>{`Top ${item().label}`}</b> : item().label} />}
    </BarList>
  ));
  await flush();
  const [home, docs] = [...container.querySelectorAll("li")];
  assert.deepEqual(texts(container), ["Top Home30", "Docs20"]);
  items.set([
    { label: "Home", value: 30 },
    { label: "Docs", value: 40 },
  ]);
  await flush();
  await flush();
  assert.deepEqual(texts(container), ["Top Docs40", "Home30"]);
  assert.equal(container.querySelectorAll("li")[0] === docs, true);
  assert.equal(container.querySelectorAll("li")[1] === home, true);
  unmount();
});

test("bar list: rows as buttons, links with attributes and an element of the app", () => {
  const picked: string[] = [];
  const { container, unmount } = render(() => (
    <BarList
      items={[
        { label: "Home", value: 3, onPress: () => picked.push("Home") },
        { label: "Docs", value: 2, href: "https://example.com", linkProps: { target: "_blank", rel: "noreferrer" } },
      ]}
    />
  ));
  const [button, link] = [...container.querySelectorAll<HTMLElement>("[data-slot=bar-list-row]")];
  assert.equal(button!.tagName, "BUTTON");
  assert.equal(button!.getAttribute("type"), "button");
  button!.click();
  assert.deepEqual(picked, ["Home"]);
  assert.deepEqual([link!.tagName, link!.getAttribute("target"), link!.getAttribute("rel")], ["A", "_blank", "noreferrer"]);
  unmount();

  const own = render(() => (
    <BarList max={10}>
      <BarList.Item label="Own" value={5} href="/own" render={(props) => <a {...props} data-router="" />} />
    </BarList>
  ));
  const row = own.container.querySelector<HTMLElement>("[data-router]")!;
  assert.equal(row.getAttribute("href"), "/own");
  assert.equal(row.className, "bar-list__row");
  assert.equal(row.textContent, "Own5");
  assert.ok(row.querySelector(":scope > [data-slot=bar-list-bar]"));
  own.unmount();
});

test("bar list: equal values keep the order of the app; a row that goes or comes in the middle leaves the others in place", async () => {
  const items = signal([
    { label: "A", value: 9 },
    { label: "B", value: 5 },
    { label: "C", value: 5 },
    { label: "D", value: 1 },
  ]);
  const r = render(() => <BarList items={items()} />);
  document.body.append(r.container);
  await flush();
  const rowOf = (label: string) => [...r.container.querySelectorAll("li")].find((row) => row.textContent!.startsWith(label));
  const [a, c, d] = [rowOf("A"), rowOf("C"), rowOf("D")];
  assert.deepEqual(texts(r.container), ["A9", "B5", "C5", "D1"]);
  items.set([
    { label: "A", value: 9 },
    { label: "E", value: 5 },
    { label: "C", value: 5 },
    { label: "D", value: 1 },
  ]);
  await flush();
  await flush();
  assert.deepEqual(texts(r.container), ["A9", "E5", "C5", "D1"]);
  assert.ok(rowOf("A") === a && rowOf("C") === c && rowOf("D") === d);
  // A row that has just come has no old place to travel from.
  assert.equal(rowOf("E")!.style.transform, "");
  r.unmount();
});

test("bar list: a new order in the middle of the way starts from where the rows are", async () => {
  const items = signal([
    { label: "A", value: 2 },
    { label: "B", value: 1 },
  ]);
  const r = render(() => <BarList items={items()} />);
  document.body.append(r.container);
  await flush();
  const list = r.container.querySelector("ol")!;
  // 40 px a row, plus the way that its transform still holds.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const at = this.parentElement === list ? [...list.children].indexOf(this) : 0;
    const top = at * 40 + Number(/, (-?[\d.]+)px\)/.exec(this.style.transform)?.[1] ?? 0);
    return { left: 0, right: 100, top, bottom: top + 36, width: 100, height: 36, x: 0, y: top } as DOMRect;
  });
  const [a] = [...list.children] as HTMLElement[];
  const wayOf = (row: HTMLElement) => Number(/, (-?[\d.]+)px\)/.exec(row.style.transform)?.[1] ?? 0);
  items.set([
    { label: "A", value: 1 },
    { label: "B", value: 2 },
  ]);
  await vi.waitFor(() => assert.ok(wayOf(a!) < 0 && wayOf(a!) > -35, a!.style.transform));
  const top = a!.getBoundingClientRect().top;
  items.set([
    { label: "A", value: 3 },
    { label: "B", value: 2 },
  ]);
  await flush();
  assert.ok(Math.abs(a!.getBoundingClientRect().top - top) < 15, `${top} → ${a!.getBoundingClientRect().top}`);
  await vi.waitFor(() => assert.equal(a!.style.transform, ""), { timeout: 3000 });
  assert.deepEqual(texts(r.container), ["A3", "B2"]);
  r.unmount();
});

test("bar list: another address keeps the link, no address makes it a plain row", async () => {
  const href = signal<string | undefined>("/a");
  const r = render(() => (
    <BarList max={10}>
      <BarList.Item label="A" value={5} href={href()} />
    </BarList>
  ));
  const row = () => r.container.querySelector<HTMLElement>("[data-slot=bar-list-row]")!;
  const link = row();
  href.set("/b");
  await flush();
  assert.equal(row() === link, true);
  assert.equal(link.getAttribute("href"), "/b");
  href.set(undefined);
  await flush();
  assert.equal(row().tagName, "DIV");
  assert.equal(row().textContent, "A5");
  r.unmount();
});
