// What changes inside a Markdown answer while it still arrives: tasks, tables, links, quotes, and a text that is replaced.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Markdown } = await import("../src/components/markdown/index.ts");
const flush = () => new Promise((r) => setTimeout(r, 20));

/** Draws a text that still arrives and gives the ways to go on with it. */
function arriving(first: string) {
  const text = signal(first);
  const isStreaming = signal(true);
  const view = render(() => <Markdown streamingSpeed={0} content={() => text()} isStreaming={() => isStreaming()} />);
  const root = view.container.querySelector("[data-slot=markdown]")!;
  return {
    root,
    write: (next: string) => (text.set(next), flush()),
    end: () => (isStreaming.set(false), flush()),
    unmount: () => view.unmount(),
  };
}

test("markdown arriving: an entry turns into a task and gets done, its list stays the same element", async () => {
  const { root, write, unmount } = arriving("- [");
  const list = root.querySelector("ul")!;
  assert.equal(list.hasAttribute("data-task"), false);
  await write("- [ ] wash");
  assert.equal(root.querySelector("ul") === list, true);
  assert.equal(list.getAttribute("data-task"), "true");
  assert.equal(root.querySelector("li")!.getAttribute("data-task"), "true");
  const box = root.querySelector("input")!;
  assert.equal(box.getAttribute("aria-label"), "To do");
  assert.equal(box.checked, false);
  await write("- [x] wash");
  assert.equal(root.querySelector("input") === box, true);
  assert.equal(box.getAttribute("aria-label"), "Done");
  assert.equal(box.checked, true);
  await write("- [x] wash\n- dry");
  assert.equal(root.querySelectorAll("li").length, 2);
  assert.equal(root.querySelectorAll("li")[1]!.hasAttribute("data-task"), false);
  assert.equal(root.querySelectorAll(".markdown__caret").length, 1);
  assert.equal(root.querySelectorAll("li")[1]!.querySelector(".markdown__caret") !== null, true);
  unmount();
});

test("markdown arriving: a table is drawn again with each cell, what stands before it stays", async () => {
  const { root, write, end, unmount } = arriving("Prices\n| a | b |");
  assert.equal(root.querySelector("table"), null);
  await write("Prices\n\n| a | b |\n|:--|--:|\n| 1 |");
  assert.equal(root.querySelectorAll("td").length, 2);
  const text = root.querySelector("p")!;
  await write("Prices\n\n| a | b |\n|:--|--:|\n| 1 | **2** |\n| 3 | 4 |");
  assert.equal(root.querySelectorAll("table").length, 1);
  assert.equal(root.querySelectorAll("td").length, 4);
  assert.equal(root.querySelector("td strong")!.textContent, "2");
  assert.equal(root.querySelectorAll("td")[1]!.style.textAlign, "right");
  assert.equal(root.querySelector("p") === text, true);
  await end();
  assert.equal(root.querySelectorAll("td").length, 4);
  unmount();
});

test("markdown arriving: list in a quote keeps one caret, a loose list draws its entries as paragraphs", async () => {
  const { root, write, unmount } = arriving("> Plan\n> 1. on");
  assert.equal(root.querySelectorAll("blockquote ol li").length, 1);
  assert.equal(root.querySelector("li p"), null);
  await write("> Plan\n> 1. one\n> 2. **tw");
  assert.equal(root.querySelector("li strong")!.textContent, "tw");
  assert.equal(root.querySelectorAll(".markdown__caret").length, 1);
  assert.equal(root.querySelector("li:last-child .markdown__caret") !== null, true);
  await write("3. a\n\n4. b");
  assert.equal(root.querySelector("blockquote"), null);
  assert.equal(root.querySelector("ol")!.getAttribute("start"), "3");
  assert.equal(root.querySelectorAll("li p").length, 2);
  assert.equal(root.querySelectorAll(".markdown__caret").length, 1);
  unmount();
});

test("markdown arriving: the end comes inside a mark, then another answer takes the place", async () => {
  const { root, write, end, unmount } = arriving("One\n\nSee [the d");
  await write("One\n\nSee [the docs](/a) and ![logo](//x.y/z.png) **not clo");
  const link = root.querySelector("a")!;
  assert.equal(link.getAttribute("href"), "/a");
  assert.equal(root.querySelector("img"), null);
  assert.equal(root.querySelector("[data-slot=markdown-image-blocked]")!.textContent, "logo");
  assert.equal(root.querySelector("strong")!.textContent, "not clo");
  await end();
  assert.equal(root.querySelector("strong"), null);
  assert.match(root.textContent!, /\*\*not clo$/);
  assert.equal(root.querySelector(".markdown__caret"), null);
  await write("Two");
  assert.equal(root.textContent, "Two");
  assert.equal(root.children.length, 1);
  unmount();
});
