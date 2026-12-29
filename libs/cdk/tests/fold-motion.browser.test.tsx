// `@rivetjs/cdk/list-motion/fold`: tags of a one-line row move without ever lying on each other. The row here has styles of its own.
import { afterEach, describe, expect, it } from "vitest";
import { attachFoldMotion, type FoldMotionController } from "../list-motion/fold.ts";

const CSS = `
  .row { position: relative; display: flex; flex-flow: row-reverse wrap; justify-content: flex-end; align-content: flex-start; column-gap: 4px;
    height: 28px; min-width: 0; padding-inline-start: 36px; overflow-y: clip; font: 14px/20px monospace; }
  .place { display: flex; flex: none; height: 28px; max-width: 100%; }
  .place:nth-child(1 of [data-fold-item]) { margin-inline-start: -36px; }
  .tag, .body { display: flex; flex: 1; min-width: 0; } .body { background: #ddd; border-radius: 6px; padding-inline: 9px; align-items: center; }
  .count { position: absolute; inset-inline-start: 0; width: 32px; height: 28px; translate: 0 -100%; background: #ddd; border-radius: 6px; }
`;

let box: HTMLElement;
let row: HTMLElement;
let motion: FoldMotionController;

/** The row without a box of its own: the field around it is the line, and the input a part of it. */
const IN_FIELD = `
  .field { position: relative; display: flex; flex-flow: row-reverse wrap; justify-content: flex-end; align-content: flex-start; gap: 60px 4px;
    box-sizing: border-box; height: 40px; padding: 6px 6px 6px 42px; overflow-y: clip; }
  .field .row { display: contents; }
  .field .place { max-width: calc(100% - 76px); }
  .field .count { inset-inline-start: 6px; translate: 0 calc(-100% - 60px); }
  .field input { order: -99; height: 28px; }
`;

/** Writes the row as a component would: keeps the elements of tags that stay. */
function show(names: readonly string[]): void {
  const known = new Map([...row.querySelectorAll<HTMLElement>("[data-fold-item]")].map((place) => [place.dataset["foldItem"], place]));
  for (const [name, place] of known) if (!names.includes(name!)) place.remove();
  names.forEach((name, index) => {
    const place = known.get(name) ?? document.createElement("span");
    if (!known.has(name)) {
      place.className = "place";
      place.dataset["foldItem"] = name;
      place.innerHTML = `<span class="tag" data-fold-tag><span class="body" data-fold-body><span data-fold-words>${name}</span></span></span><span class="count" data-fold-count><span data-fold-number></span></span>`;
      row.append(place);
    }
    place.style.order = String(-index);
    place.querySelector("[data-fold-number]")!.textContent = `+${index + 1}`;
  });
}

/** The counters that lie on the visible line and are not hidden. */
const shownCounts = (): HTMLElement[] =>
  [...row.querySelectorAll<HTMLElement>("[data-fold-count]")].filter(
    (count) => count.getBoundingClientRect().top > row.getBoundingClientRect().top - 2 && getComputedStyle(count).visibility === "visible",
  );

const change = async (names: readonly string[]): Promise<void> => {
  motion.before();
  show(names);
  await Promise.resolve();
  await Promise.resolve();
};

const setUp = (names: readonly string[], { width = 320, dir = "ltr", typed = "", isInField = false } = {}): void => {
  box = document.createElement("div");
  box.dir = dir;
  box.innerHTML = `<style>${CSS}${isInField ? IN_FIELD : ""}</style><div class="field" style="display:flex;width:${width}px"><span class="row" data-fold></span><input style="flex:1 0 72px;width:72px;min-width:72px;border:0;padding:0 0 0 8px;font:14px/20px monospace"></div>`;
  document.body.append(box);
  row = box.querySelector(".row")!;
  box.querySelector("input")!.value = typed;
  show(names);
  motion = attachFoldMotion(row);
};

/** Puts everything that moves to one moment. */
const at = (ms: number): void => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = ms;
  }
};

/** What a person sees of a tag: where its two windows overlap. */
const seen = (name: string): { left: number; right: number; width: number } => {
  const tag = row.querySelector(`[data-fold-item="${name}"] [data-fold-tag]`)!;
  const outer = tag.getBoundingClientRect();
  const inner = tag.firstElementChild!.getBoundingClientRect();
  const left = Math.max(outer.left, inner.left);
  const right = Math.min(outer.right, inner.right);
  return { left, right, width: right - left };
};
const field = (): DOMRect => box.querySelector("input")!.getBoundingClientRect();
const countOf = (name: string): DOMRect => row.querySelector(`[data-fold-item="${name}"] [data-fold-count]`)!.getBoundingClientRect();

afterEach(() => {
  motion.destroy();
  box.remove();
});

describe("fold motion", () => {
  it("a new tag opens at the place where one types, and the field makes room for it", async () => {
    setUp(["cat"]);
    const start = field().left;
    await change(["cat", "kangaroo"]);
    at(0);
    expect(seen("kangaroo").width).toBeLessThan(1);
    expect(field().left).toBeCloseTo(start, 0);
    for (const ms of [40, 90, 160, 300]) {
      at(ms);
      expect(field().left - seen("kangaroo").right, `field at ${ms}`).toBeGreaterThan(-0.6);
    }
  });

  it("typed words become the tag without moving", async () => {
    setUp(["cat"], { typed: "kang" });
    const words = field().left + 8;
    await change(["cat", "kangaroo"]);
    at(0);
    const text = row.querySelector('[data-fold-item="kangaroo"] [data-fold-words]')!.getBoundingClientRect();
    expect(text.left).toBeCloseTo(words, 0);
    expect(seen("kangaroo").width).toBeGreaterThan(18 + 4 * 8);
    // The field, with its own words back in it, waits behind them.
    for (const ms of [0, 40, 90, 200]) {
      at(ms);
      expect(field().left - seen("kangaroo").right, `field at ${ms}`).toBeGreaterThan(-0.6);
    }
  });

  for (const dir of ["ltr", "rtl"]) {
    it(`the oldest tag turns into the counter (${dir})`, async () => {
      setUp(["cat", "dog"], { dir, width: 250 });
      const before = seen("cat");
      await change(["cat", "dog", "kangaroo"]);
      at(0);
      expect(seen("cat").left).toBeCloseTo(before.left, 0);
      expect(seen("cat").width).toBeCloseTo(before.width, 0);
      at(359.9);
      const count = countOf("cat");
      expect(seen("cat").left).toBeCloseTo(count.left, 0);
      expect(seen("cat").width).toBeCloseTo(count.width, 0);
      expect(row.offsetHeight).toBe(28);
    });
  }

  it("no tag runs into its neighbour, also when changes come before the last one is over", async () => {
    setUp(["cat"], { width: 300 });
    const steps = [
      ["cat", "dog"],
      ["cat", "dog", "kangaroo"],
      ["cat", "dog", "kangaroo", "panda"],
      ["cat", "dog", "panda"],
      ["cat", "dog"],
    ];
    const all = ["cat", "dog", "kangaroo", "panda"];
    for (const names of steps) {
      await change(names);
      for (const ms of [0, 30, 60, 90]) {
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = Number(animation.currentTime) + (ms ? 30 : 0);
        }
        const there = all.filter((name) => names.includes(name)).map(seen);
        // Folded ones lie under the counter, on each other.
        const open = there.filter(({ width, left }) => width > 0 && left - row.getBoundingClientRect().left > 33);
        open.slice(1).forEach((tag, index) => expect(tag.left - open[index]!.right, `${names} at ${ms}`).toBeGreaterThan(-0.6));
      }
    }
  });

  it("in a field that is the line itself: the tag folds, the input stays right behind the newest one", async () => {
    setUp(["cat", "dog"], { width: 250, isInField: true });
    const [before, place] = [seen("cat"), field().left];
    expect(place - seen("dog").right).toBeCloseTo(4, 0);
    await change(["cat", "dog", "kangaroo"]);
    at(0);
    expect(seen("cat").left).toBeCloseTo(before.left, 0);
    expect(field().left).toBeCloseTo(place, 0);
    at(359.9);
    expect(seen("dog").left).toBeCloseTo(countOf("dog").left, 0);
    expect(seen("cat").width).toBeCloseTo(countOf("cat").width, 0);
    expect(field().left - seen("kangaroo").right).toBeCloseTo(4, 0);
    await change(["cat", "dog"]);
    at(0);
    const copy = row.querySelector("[inert] [data-fold-tag]")!.getBoundingClientRect();
    expect(copy.top).toBeCloseTo(row.querySelector('[data-fold-item="dog"]')!.getBoundingClientRect().top, 0);
  });

  it("the first tag begins where one types, also when the row had no box while it was empty", async () => {
    setUp([], { isInField: true });
    row.style.display = "none";
    const start = field().left;
    motion.before();
    row.style.display = "";
    show(["cat"]);
    await Promise.resolve();
    await Promise.resolve();
    at(0);
    expect(field().left).toBeCloseTo(start, 0);
  });

  it("a change halfway goes on from where everything is", async () => {
    setUp(["cat"]);
    await change(["cat", "kangaroo"]);
    at(80);
    const [tag, place] = [seen("kangaroo"), field().left];
    await change(["cat", "kangaroo", "dog"]);
    expect(seen("kangaroo").right).toBeCloseTo(tag.right, 0);
    expect(field().left).toBeCloseTo(place, 0);
  });

  it("the number stays the app's: it rolls to the new one and follows what the app writes afterwards", async () => {
    setUp(["cat", "dog", "kangaroo", "panda"], { width: 250 });
    const number = (): HTMLElement => row.querySelector('[data-fold-item="kangaroo"] [data-fold-number]')!;
    const words = number().firstChild as Text;
    expect(words.data).toBe("+3");
    motion.before();
    row.querySelector('[data-fold-item="cat"]')!.remove();
    // As a binding does it: the same text node gets the new words.
    words.data = "+2";
    await Promise.resolve();
    await Promise.resolve();
    expect(number().firstChild).not.toBe(words);
    await new Promise((done) => setTimeout(done, 1000));
    expect(number().firstChild).toBe(words);
    expect(number().textContent).toBe("+2");
    expect(number().getAttribute("style") ?? "").toBe("");
  });

  it("two tags fold at once: no older number is seen while the new one comes", async () => {
    setUp(["Ann", "Bob"], { width: 230 });
    expect(shownCounts()).toEqual([]);
    await change(["Ann", "Bob", "Maximilian"]);
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    expect(shownCounts().filter((count) => getComputedStyle(count).opacity !== "0")).toEqual([]);
    motion.finish();
    expect(shownCounts().at(-1)!.textContent).toBe("+2");
  });

  it("leaves nothing behind", async () => {
    setUp(["cat", "dog", "kangaroo"], { width: 250 });
    const clean = row.innerHTML;
    await change(["cat", "dog"]);
    expect(row.querySelectorAll("[inert]")).toHaveLength(1);
    await change(["cat", "dog", "kangaroo"]);
    for (const animation of document.getAnimations()) animation.finish();
    await new Promise((done) => setTimeout(done, 1000));
    expect(row.querySelectorAll("[inert]")).toHaveLength(0);
    const withoutOrder = (html: string): string => html.replace(/ style="(order: [^"]*)?"/g, "");
    expect(withoutOrder(row.innerHTML)).toBe(withoutOrder(clean));
    expect(document.getAnimations()).toHaveLength(0);
  });
});
