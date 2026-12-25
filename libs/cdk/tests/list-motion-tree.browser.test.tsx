// `Tree` with list motion and the mark under the pointer (`beforeRowsChange`, `rowMark`): folders that open and fold, sections, a window of
// a long tree, a drop. The clock of the animations is moved by hand.
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { signal, type Signal } from "@rivetjs/reactivity";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { Button } from "../button/index.tsx";
import { Collection } from "../collections/components.tsx";
import type { Key } from "../collections/types.ts";
import { attachListMotion, type ListMotionController } from "../list-motion/index.ts";
import { attachRowMark } from "../row-mark/index.ts";
import { Tree, TreeHeader, TreeItem, TreeItemContent, TreeSection } from "../tree/index.tsx";
import { CollectionVirtualizer, ListLayout } from "../virtualizer/index.tsx";

interface File {
  id: string;
  kids?: File[];
}
const folder = (id: string, n: number): File => ({ id, kids: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}` })) });
const FILES: File[] = [folder("src", 3), folder("lib", 2), { id: "read" }, { id: "pkg" }];

const BASE = `.host { position: relative; width: 320px } .card { background: #eee } .tree { position: relative; isolation: isolate }
  .row { box-sizing: border-box; min-height: 40px; display: flex; align-items: center; padding-inline-start: calc(var(--tree-item-level) * 20px) }
  .head { padding: 6px 8px } .tree::before { content: ""; position: absolute; z-index: -1; left: 0; width: 9px; top: var(--rv-row-mark-top); height: var(--rv-row-mark-height) }`;

let motion: ListMotionController | undefined;
let style: HTMLStyleElement | undefined;
afterEach(() => {
  motion?.destroy();
  cleanup();
  style?.remove();
  document.body.removeAttribute("style");
  scrollTo(0, 0);
});

const item = (file: File): unknown => (
  <TreeItem id={file.id} textValue={file.id} class="row" data-name={file.id}>
    <TreeItemContent>
      {({ hasChildItems }: { hasChildItems: () => boolean }) => (
        <>
          {hasChildItems() ? <Button slot="chevron">+</Button> : null}
          <span>{file.id}</span>
        </>
      )}
    </TreeItemContent>
    <Collection items={file.kids ?? []}>{item as never}</Collection>
  </TreeItem>
);

interface Options {
  files?: Signal<File[]> | File[];
  open?: string[];
  css?: string;
  children?: unknown;
}
function mount({ files = FILES, open = ["src"], css = "", children }: Options = {}) {
  style = document.head.appendChild(document.createElement("style"));
  style.textContent = BASE + css;
  motion = attachListMotion();
  const expanded = signal(new Set<Key>(open));
  const props = {
    "aria-label": "Files",
    class: "tree",
    expandedKeys: expanded,
    beforeRowsChange: motion.before,
    rowMark: (tree: HTMLElement) => attachRowMark(tree, { rows: '[role="row"][data-key]' }),
    ...(children ? { children } : { items: files, children: item }),
  };
  const { container } = render(() => (
    <div class="host">
      <div class="card">
        <Tree {...(props as object as { children: never })} />
        <div class="foot">Total</div>
      </div>
    </div>
  ));
  const host = container.querySelector<HTMLElement>(".host")!;
  const tree = host.querySelector<HTMLElement>(".tree")!;
  const row = (id: string): HTMLElement => tree.querySelector<HTMLElement>(`[data-key="${id}"]`)!;
  const page = {
    host,
    tree,
    row,
    expanded,
    /** All animations at the same moment; `Infinity`: the last one. */
    at(ms: number) {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = Math.min(ms, (animation.effect!.getTiming().duration as number) - 0.001);
      }
    },
    async press(id: string) {
      await userEvent.setup({ delay: null }).click(row(id).querySelector("button")!);
      await flush();
    },
    /** Everything that is seen, rows that leave too: name, top, height and how pale. */
    seen: () =>
      [...host.querySelectorAll<HTMLElement>("[data-name], .foot, .head")]
        .map((element) => {
          const { left, top, height, width } = element.getBoundingClientRect();
          let opacity = 1;
          for (let box: HTMLElement | null = element; box && box !== host; box = box.parentElement) opacity *= Number(getComputedStyle(box).opacity);
          return { name: element.dataset.name ?? element.textContent!, top, left, width, height, opacity };
        })
        .filter(({ opacity }) => opacity > 0.02)
        .sort((a, b) => (a.name < b.name ? -1 : 1)),
    top: (id: string) => page.seen().find(({ name }) => name === id)!.top,
  };
  return page;
}
const isStill = (element: Element): boolean => element.getAnimations().length === 0;
const same = (now: ReturnType<ReturnType<typeof mount>["seen"]>, rest: typeof now, note: string): void => {
  expect(
    now.map(({ name }) => name),
    note,
  ).toEqual(rest.map(({ name }) => name));
  now.forEach((one, i) => {
    for (const side of ["left", "top", "width", "height", "opacity"] as const)
      expect(Math.abs(one[side] - rest[i]![side]), `${note}: ${one.name}, ${side}`).toBeLessThan(side === "opacity" ? 0.02 : 0.75);
  });
};

describe("folders", () => {
  it("opens out of the folder and folds into it; the pressed row and those above it stay", async () => {
    const page = mount({ open: [] });
    const before = page.seen();
    await page.press("lib");
    expect(page.row("lib0")).toBeTruthy();
    page.at(0);
    same(page.seen(), before, "first moment");
    expect(isStill(page.row("src")) && isStill(page.row("lib"))).toBe(true);
    let last = page.top("read");
    for (const ms of [40, 80, 140, 220]) {
      page.at(ms);
      expect(page.top("read")).toBeGreaterThan(last);
      last = page.top("read");
      expect(Math.abs(page.top("pkg") - last - 40), "rows go on touching").toBeLessThan(0.75);
    }
    page.at(Infinity);
    const end = page.seen();
    motion!.finish();
    same(end, page.seen(), "last moment");
  });

  it("the rows that fold in keep their words and icons until they are gone", async () => {
    const page = mount({ open: ["src"] });
    await page.press("src");
    page.at(40);
    const leaving = [...page.host.querySelectorAll<HTMLElement>("[data-list-leaving] [data-name]")];
    expect(leaving.map((row) => row.textContent)).toEqual(["src0", "src1", "src2"]);
    expect(leaving.every((row) => row.querySelector("span")!.getBoundingClientRect().width > 0)).toBe(true);
  });

  it("turns round halfway, from the place where the rows are", async () => {
    const page = mount({ open: [] });
    await page.press("src");
    page.at(80);
    const halfway = page.top("lib");
    expect(halfway).toBeGreaterThan(page.row("src").getBoundingClientRect().bottom + 5);
    await page.press("src");
    page.at(0);
    expect(Math.abs(page.top("lib") - halfway)).toBeLessThan(1);
    page.at(Infinity);
    expect(Math.abs(page.top("lib") - page.row("src").getBoundingClientRect().bottom)).toBeLessThan(0.75);
  });

  it("rows out of the picture are not touched", async () => {
    const page = mount({ files: [folder("src", 3), ...Array.from({ length: 150 }, (_, i) => ({ id: `f${i}` }))], open: [] });
    await page.press("src");
    expect(isStill(page.row("f0"))).toBe(false);
    expect(page.row("f140").getAttribute("style") ?? "").not.toMatch(/z-index|position/);
    expect(isStill(page.row("f140"))).toBe(true);
  });
});

const sections = (): unknown => (
  <>
    <TreeSection id="one" class="section">
      <TreeHeader class="head">One</TreeHeader>
      {item(FILES[0]!) as never}
    </TreeSection>
    <TreeSection id="two" class="section">
      <TreeHeader class="head">Two</TreeHeader>
      {item(FILES[1]!) as never}
    </TreeSection>
  </>
);
it("a folder in a section: its rows move, and so do the sections below it", async () => {
  const page = mount({ children: sections, open: ["src"] });
  const before = page.seen();
  await page.press("src");
  expect(page.row("src0")).toBeNull();
  page.at(0);
  same(page.seen(), before, "first moment");
  expect(isStill(page.tree.querySelector(".section")!), "rows move, not their section").toBe(true);
  page.at(Infinity);
  const end = page.seen();
  motion!.finish();
  same(end, page.seen(), "last moment");
});

it("something dropped is at its place at once, the same change by a key moves", async () => {
  const files = signal(FILES);
  const page = mount({ files, open: [] });
  const swap = (type: string): Promise<void> => {
    page.host.addEventListener(type, () => files.set([...files()].reverse()), { once: true });
    page.host.dispatchEvent(type === "drop" ? new DragEvent(type) : new KeyboardEvent(type, { key: "Enter" }));
    return flush();
  };
  await swap("drop");
  expect(motion!.isMoving).toBe(false);
  await swap("keydown");
  expect(motion!.isMoving).toBe(true);
});

it("a virtualized tree: the rows of the window move, by the order of all rows", async () => {
  motion = attachListMotion({ frame: null });
  const expanded = signal(new Set<Key>());
  const files = [folder("src", 3), ...Array.from({ length: 300 }, (_, i) => ({ id: `f${i}` }))];
  const changes: { from: number; to: number }[] = [];
  const count = (order: Iterable<unknown> | undefined): number => [...(order ?? [])].length;
  const { container } = render(() => (
    <CollectionVirtualizer layout={ListLayout} layoutOptions={{ rowHeight: 40 }}>
      <Tree
        aria-label="Files"
        class="tree"
        style={{ height: "300px", width: "300px", overflow: "auto", display: "block" }}
        items={files}
        expandedKeys={expanded}
        beforeRowsChange={(change) => {
          changes.push({ from: count(change.from), to: count(change.to) });
          motion!.before(change);
        }}
      >
        {item as never}
      </Tree>
    </CollectionVirtualizer>
  ));
  await expect.poll(() => container.querySelectorAll("[data-key]").length).toBeGreaterThan(5);
  const near = container.querySelector<HTMLElement>('[data-key="f0"]')!;
  const { top } = near.getBoundingClientRect();
  container.addEventListener("click", () => expanded.set(new Set(["src"])), { once: true });
  container.dispatchEvent(new MouseEvent("click"));
  await flush();
  expect(container.querySelector('[data-key="src0"]')).toBeTruthy();
  // The folder is one row and its content, as the collection counts them.
  expect(changes).toContainEqual({ from: 301, to: 305 });
  for (const animation of document.getAnimations()) (animation.pause(), (animation.currentTime = 0));
  expect(Math.abs(container.querySelector('[data-key="f0"]')!.getBoundingClientRect().top - top)).toBeLessThan(0.75);
  expect(motion.isMoving).toBe(true);
});

describe("the mark under the pointer", () => {
  const point = (element: HTMLElement, type = "pointermove", y = 0): void => {
    const { left, top } = element.getBoundingClientRect();
    element.dispatchEvent(new PointerEvent(type, { bubbles: type !== "pointerleave", pointerType: "mouse", clientX: left + 5, clientY: top + 5 + y }));
  };

  it("stays on the folder that is pressed, and goes with the pointer although the folder is open", async () => {
    const page = mount({ open: [] });
    await userEvent.setup({ delay: null }).click(page.row("src").querySelector("button")!);
    point(page.row("src"));
    expect(page.tree.dataset.rowMark).toBe("on");
    await page.press("src");
    await page.press("src");
    point(page.row("src"), "pointermove", 1);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(page.tree.dataset.rowMark).toBe("on");
    expect(page.row("src").getAttribute("aria-expanded")).toBe("true");
    page.tree.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    expect(page.tree.dataset.rowMark).toBe("");
  });

  it("goes when a folder above its row opens", async () => {
    const page = mount({ open: [] });
    await userEvent.setup({ delay: null }).click(page.row("src").querySelector("button")!);
    await page.press("src");
    motion!.finish();
    point(page.row("read"));
    expect(page.tree.dataset.rowMark).toBe("on");
    page.expanded.set(new Set(["src"]));
    await flush();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(page.tree.dataset.rowMark).toBe("");
  });
});

describe.each(
  Object.entries({
    "another font": "* { font-family: Georgia, serif; font-size: 23px; line-height: 1.9 }",
    "28 px rows": ".row { min-height: 0; height: 28px }",
    "thick borders": ".card { border: 7px solid red } .row { border: 5px solid blue }",
    "gaps and padding": ".tree, .section { display: grid; gap: 9px } .tree { padding: 13px 22px 5px 9px }",
    "round card": ".card { border-radius: 40px; overflow: clip; box-shadow: 0 6px 24px #0005 }",
    "content-box": ".host * { box-sizing: content-box }",
    "right to left": ".host { direction: rtl }",
    zoom: ".host { zoom: 1.25 }",
    "scaled box": ".host { transform: scale(1.13); transform-origin: 0 0 }",
    "space between sections": ".section + .section { padding-top: 22px; border-top: 3px solid }",
    "transitions everywhere": ".host * { transition: all 0.3s }",
  }),
)("%s", (_name, css) => {
  it.each([
    ["files", undefined],
    ["sections", sections],
  ])("%s: the first and the last moment look like the tree at rest", async (_kind, children) => {
    const page = mount({ css, children, open: ["src"] });
    for (const id of ["src", "lib", "src"]) {
      const before = page.seen();
      await page.press(id);
      page.at(0);
      same(page.seen(), before, `${id}, first moment`);
      page.at(Infinity);
      const end = page.seen();
      motion!.finish();
      page.at(Infinity);
      same(end, page.seen(), `${id}, last moment`);
      expect(page.host.querySelector("[data-list-leaving], [data-list-ground], .card[style], .tree[style*=position]")).toBeNull();
    }
  });
});
