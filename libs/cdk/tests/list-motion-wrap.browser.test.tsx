// `@rivetjs/cdk/list-motion/wrap` in Chromium: tags that come, go and change lines. Time stands still, so every moment is the same everywhere.
import { Button } from "../button/index.tsx";
import { createListData } from "../data/index.tsx";
import { Tag, TagGroup, TagList } from "../tag-group/index.tsx";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, expect, it, vi } from "vitest";

import { attachWrapMotion } from "../list-motion/wrap.ts";

let undo: (() => void)[] = [];
afterEach(() => {
  for (const fn of undo.reverse()) fn();
  undo = [];
  vi.restoreAllMocks();
});

function mount(first: string, { width = 200, dir = "ltr" } = {}) {
  const host = document.body.appendChild(document.createElement("div"));
  host.dir = dir;
  host.style.width = `${width}px`;
  host.innerHTML = '<div class="rows" style="display:flex;flex-wrap:wrap;gap:6px"></div>';
  const rows = host.firstElementChild as HTMLElement;
  const options = { isDisabled: false };
  const motion = attachWrapMotion(options);
  undo.push(() => host.remove(), motion.destroy);
  const elements = new Map<string, HTMLElement>();
  const put = (keys: string): void => {
    for (const [key, element] of elements) if (!keys.includes(key)) (element.remove(), elements.delete(key));
    for (const key of keys) {
      if (!elements.has(key)) {
        const tag = document.createElement("div");
        tag.id = `tag-${key}`;
        tag.dataset.key = key;
        tag.style.cssText = "width:56px;height:28px";
        tag.textContent = key;
        elements.set(key, tag);
      }
      rows.append(elements.get(key)!);
    }
  };
  put(first);
  return {
    host,
    rows,
    motion,
    options,
    put,
    element: (key: string) => elements.get(key)!,
    left: (key: string) => elements.get(key)!.getBoundingClientRect().left,
  };
}
type Tags = ReturnType<typeof mount>;
const press = async (...changes: [Tags, string][]): Promise<void> => {
  document.body.addEventListener(
    "click",
    () => {
      for (const [list] of changes) list.motion.before({ rows: list.rows });
      for (const [list, keys] of changes) list.put(keys);
    },
    { once: true },
  );
  document.body.dispatchEvent(new MouseEvent("click"));
  await Promise.resolve();
  for (const animation of document.getAnimations()) animation.pause();
};
const at = (ms: number): void => document.getAnimations().forEach((animation) => (animation.currentTime = ms));
const copies = (list: Tags): HTMLElement[] => [...list.host.querySelectorAll<HTMLElement>("[data-list-leaving]")];

it("a tag that leaves shrinks where it was, its neighbours close up after it", async () => {
  const list = mount("abc");
  const [b, c] = [list.left("b"), list.left("c")];
  await press([list, "ac"]);
  expect(copies(list)).toHaveLength(1);
  const copy = copies(list)[0]!;
  expect([copy.inert, copy.getAttribute("aria-hidden"), copy.querySelector("[id], [data-key]")]).toEqual([true, "true", null]);
  at(0);
  expect(list.left("c")).toBeCloseTo(c, 0);
  at(30);
  expect(list.left("c"), "waits a moment").toBeCloseTo(c, 0);
  at(2000);
  expect(list.left("c")).toBeCloseTo(b, 0);
  list.motion.finish();
  expect(copies(list)).toHaveLength(0);
});

it("undo half way: everything goes on from where it is", async () => {
  const list = mount("abc");
  await press([list, "ac"]);
  at(110);
  const c = list.left("c");
  await press([list, "abc"]);
  at(0);
  expect(list.left("c")).toBeCloseTo(c, 0);
  at(2000);
  expect(list.left("c")).toBeCloseTo(list.left("a") + 124, 0);
});

it.each(["ltr", "rtl"])("a tag that changes lines goes out at one end and comes in at the other, no diagonals: %s", async (dir) => {
  const list = mount("abcd", { dir });
  const side = dir === "rtl" ? -1 : 1;
  const place = list.left("c");
  expect(list.element("d").offsetTop).toBeGreaterThan(list.element("c").offsetTop);
  await press([list, "bcd"]);
  at(20);
  const old = copies(list).map((copy) => copy.textContent);
  expect(old).toContain("d");
  expect((list.left("d") - place) * side, "comes in from outside").toBeGreaterThan(0);
  expect(list.element("d").getBoundingClientRect().top).toBeCloseTo(list.rows.getBoundingClientRect().top, 0);
  at(2000);
  expect(list.left("d")).toBeCloseTo(place, 0);
});

it("a tag that goes to another list in the same change flies there, and leaves no copy behind", async () => {
  const chosen = mount("ab");
  const shelf = mount("xyz");
  const from = shelf.element("y").getBoundingClientRect();
  await press([chosen, "aby"], [shelf, "xz"]);
  at(0);
  const now = chosen.element("y").getBoundingClientRect();
  expect([now.left, now.top].map(Math.round)).toEqual([from.left, from.top].map(Math.round));
  expect(copies(shelf)).toHaveLength(0);
  at(2000);
  expect(chosen.left("y")).toBeCloseTo(chosen.left("b") + 62, 0);
});

it("another list, isDisabled, live data in quick turns: at once", async () => {
  const list = mount("abc");
  await press([list, "xyz"]);
  expect(document.getAnimations()).toHaveLength(0);
  list.options.isDisabled = true;
  await press([list, "xy"]);
  expect(document.getAnimations()).toHaveLength(0);
  list.options.isDisabled = false;
  // Long enough after the press: nobody asked for what comes now.
  await new Promise((resolve) => setTimeout(resolve, 150));
  for (const [keys, copy] of [
    ["xyz", 0],
    ["xz", 0],
  ] as const) {
    list.motion.before({ rows: list.rows });
    list.put(keys);
    await Promise.resolve();
    expect(copies(list), keys).toHaveLength(copy);
    list.motion.finish();
  }
});

it("tags outside the window are left alone", async () => {
  const list = mount("abc");
  list.host.style.marginTop = "5000px";
  await press([list, "ac"]);
  expect(document.getAnimations()).toHaveLength(0);
});

it("reduced motion: nothing travels", async () => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }) as never,
  );
  const list = mount("abc");
  await press([list, "acd"]);
  const names = document.getAnimations().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame)));
  expect(names).not.toContain("transform");
  expect(copies(list)).toHaveLength(0);
});

it("a real `TagGroup`: the tag that goes keeps its words, although the framework empties it", async () => {
  const tags = createListData({ initialItems: ["News", "Travel", "Gaming"].map((name) => ({ id: name, name })) });
  const motion = attachWrapMotion();
  const { container } = render(() => (
    <TagGroup aria-label="Topics" onRemove={(keys: Set<string | number>) => tags.remove(...keys)}>
      <TagList items={tags.items} style={{ display: "flex", position: "relative", isolation: "isolate" }} beforeRowsChange={motion.before}>
        {
          ((tag: { id: string; name: string }) => (
            <Tag id={tag.id} textValue={tag.name}>
              {({ allowsRemoving }: { allowsRemoving: boolean }) => (
                <>
                  {tag.name}
                  {allowsRemoving ? <Button slot="remove">x</Button> : null}
                </>
              )}
            </Tag>
          )) as never
        }
      </TagList>
    </TagGroup>
  ));
  try {
    document.body.addEventListener("click", () => tags.remove("Travel"), { once: true });
    document.body.dispatchEvent(new MouseEvent("click"));
    await flush();
    for (const animation of document.getAnimations()) animation.pause();
    const leaving = [...container.querySelectorAll<HTMLElement>("[data-list-leaving]")];
    expect(leaving.map((box) => box.textContent)).toEqual(["Travelx"]);
    expect(leaving[0]!.querySelector("button")!.getBoundingClientRect().width).toBeGreaterThan(0);
  } finally {
    motion.destroy();
    cleanup();
  }
});

it("the page's first click only hides the tag under the pointer until the next frame, already emptied: it goes like any other", async () => {
  const list = mount("abc");
  const [a, c] = [list.element("a"), list.left("c")];
  document.body.addEventListener(
    "click",
    () => {
      list.motion.before({ rows: list.rows });
      a.textContent = "";
      Object.assign(a.style, { display: "block", position: "absolute", visibility: "hidden" });
      a.hidden = true;
    },
    { once: true },
  );
  document.body.dispatchEvent(new MouseEvent("click"));
  await Promise.resolve();
  for (const animation of document.getAnimations()) animation.pause();
  a.remove();
  expect(copies(list).map((copy) => [copy.textContent, copy.querySelector("[hidden]")])).toEqual([["a", null]]);
  at(0);
  expect(list.left("c"), "its neighbours start where they were").toBeCloseTo(c, 0);
  expect(getComputedStyle(copies(list)[0]!.querySelector<HTMLElement>("[style*='width: 56px'], [style*='width:56px']")!).visibility).toBe("visible");
});
