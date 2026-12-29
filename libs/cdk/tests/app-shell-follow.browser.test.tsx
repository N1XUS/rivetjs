import { afterEach, describe, expect, it } from "vitest";
import { createBox } from "../app-shell/box.ts";
import type { Film } from "../app-shell/film.ts";
import type { Followers } from "../app-shell/follow.ts";
import { createStage, type Stage } from "../app-shell/stage.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });

/** A menu that is cut at its edge, a page beside it with a card behind, and a line between them. */
const STYLES = `
  .t-shell { position: relative; width: 800px; height: 300px; overflow: hidden; --menu: 240px }
  .t-shell[data-closed] { --menu: 56px }
  .t-cut { position: absolute; inset-block: 0; inset-inline-end: calc(100% - var(--menu)); width: 1200px; overflow: hidden }
  .t-inner { position: absolute; inset-block: 0; inset-inline-start: calc(1200px - var(--menu)); width: 240px }
  .t-page { position: absolute; inset-block: 0; inset-inline: var(--menu) 0 }
  .t-line { position: absolute; inset-block: 0; width: 1px; inset-inline-start: calc(var(--menu) - 1px) }
  .t-card { position: absolute; inset-block: 0; inset-inline: calc(var(--menu) + 8px) 8px }
  .t-card > i { position: absolute; top: 0; height: 100%; transform-origin: 0 0 }
  .t-shell:dir(rtl) .t-card > i { transform-origin: 100% 0 }
  .t-card > :nth-child(1) { left: 0; width: 20px }
  .t-card > :nth-child(2) { left: 20px; right: 20px }
  .t-card > :nth-child(3) { right: 0; width: 20px }`;

const box = (element: Element): DOMRect => element.getBoundingClientRect();

describe("app-shell followers", () => {
  let root: HTMLElement;
  let stage: Stage;
  let film: Film;
  let followers: Followers;
  let style: HTMLStyleElement;
  let card: HTMLElement;
  const find = (name: string): HTMLElement => root.querySelector(`.t-${name}`)!;

  /** Writes the page and follows all its parts. */
  function start(direction: "ltr" | "rtl" = "ltr"): void {
    style = document.createElement("style");
    style.textContent = STYLES;
    root = document.createElement("div");
    root.className = "t-shell";
    root.dir = direction;
    root.innerHTML = `<div class="t-cut"><div class="t-inner"></div></div><div class="t-page"></div><i class="t-line"></i>`;
    card = createBox(document, "page");
    card.classList.add("t-card");
    root.append(card);
    document.body.append(style, root);

    stage = createStage(root);
    ({ film, followers } = stage);
    const cut = find("cut");
    followers.add(cut);
    followers.add(find("inner"), { inside: cut });
    followers.add(find("page"));
    followers.add(find("line"));
    for (const piece of card.children) followers.add(piece as HTMLElement, { sides: ["x", "width"] });
  }

  /** Opens or closes the menu: the layout first, then the way there. */
  function toggle(): void {
    root.toggleAttribute("data-closed");
    stage.play();
  }

  afterEach(() => {
    film.destroy();
    root.remove();
    style.remove();
  });

  for (const direction of ["ltr", "rtl"] as const) {
    it(`keeps edge, line, page and card together on the whole way (${direction})`, async () => {
      start(direction);
      const isRtl = direction === "rtl";
      const inner = box(find("inner"));
      toggle();
      let between = 0;
      for (let i = 0; i < 90 && film.isPlaying; i++) {
        await frames(1);
        const edge = isRtl ? box(find("cut")).left : box(find("cut")).right;
        const line = box(find("line"));
        const page = box(find("page"));
        const [first, middle, last] = [...card.children].map(box);
        const width = isRtl ? box(root).right - edge : edge - box(root).left;
        if (width > 60 && width < 236) between++;

        expect(Math.abs((isRtl ? line.left : line.right) - edge)).toBeLessThan(0.6);
        expect(Math.abs((isRtl ? page.right : page.left) - edge)).toBeLessThan(0.6);
        expect(Math.abs((isRtl ? last!.right : first!.left) - edge)).toBeLessThan(8.6);
        // The middle reaches both ends, and the ends keep their size.
        expect(Math.abs(middle!.left - first!.right)).toBeLessThan(0.6);
        expect(Math.abs(middle!.right - last!.left)).toBeLessThan(0.6);
        expect(first!.width).toBeCloseTo(20, 2);
        // What is in the menu does not move while its edge does.
        expect(Math.abs(box(find("inner")).left - inner.left)).toBeLessThan(0.6);
      }
      expect(between).toBeGreaterThan(5);
      expect(film.isPlaying).toBe(false);
      for (const element of root.querySelectorAll<HTMLElement>("*")) expect(element.style.transform).toBe("");
    });
  }

  it("turns around from where it is", async () => {
    start();
    toggle();
    await frames(7);
    const before = box(find("page")).left;
    toggle();
    expect(Math.abs(box(find("page")).left - before)).toBeLessThan(2);
  });

  it("lets something that was not on the page start at its place", () => {
    start();
    const line = find("line");
    line.style.display = "none";
    toggle();
    film.settle();
    line.style.display = "";
    toggle();
    expect(line.getAnimations()).toHaveLength(0);
    expect(find("page").getAnimations()).toHaveLength(1);
  });

  it("lets a hand lead everything between two layouts, and goes on with its speed", async () => {
    start();
    const page = find("page");
    const middle = card.children[1]!;
    const hand = stage.scrub(() => root.setAttribute("data-closed", ""));
    expect(box(page).left).toBeCloseTo(240, 1);
    hand.to(0.5);
    expect(box(page).left).toBeCloseTo(148, 1);
    expect(box(middle).left).toBeCloseTo(176, 1);
    expect(box(middle).right).toBeCloseTo(772, 1);

    // Let go halfway, thrown back towards the open menu.
    root.removeAttribute("data-closed");
    hand.release(-4);
    expect(Math.abs(box(page).left - 148)).toBeLessThan(8);
    await frames(3);
    expect(box(page).left).toBeGreaterThan(160);
    for (let i = 0; i < 90 && film.isPlaying; i++) await frames(1);
    expect(box(page).left).toBe(240);
    expect(page.style.transform).toBe("");
  });

  it("draws only what moves", () => {
    start();
    const still = document.createElement("b");
    root.append(still);
    followers.add(still);
    toggle();
    expect(still.style.transform).toBe("");
    expect(find("page").style.transform).not.toBe("");
  });

  it("carries what follows only its height along with the menu around it", async () => {
    start();
    const menu = find("cut");
    const row = document.createElement("b");
    row.style.cssText = "position: absolute; inset: 0 auto auto 8px";
    menu.append(row);
    followers.add(row, { sides: ["y"], inside: menu });
    toggle();
    for (let i = 0; i < 6; i++) {
      await frames(1);
      expect(box(row).left - box(menu).left).toBeCloseTo(8, 1);
    }
  });

  it("does not scale what is cut off at the ends of a piece", async () => {
    start();
    const middle = card.children[1] as HTMLElement;
    followers.remove(middle);
    middle.style.transformOrigin = "2px 0";
    followers.add(middle, { sides: ["x", "width"], cut: 2 });
    root.style.setProperty("--menu", "640px");
    stage.jump();
    root.style.setProperty("--menu", "56px");
    stage.play();
    await frames(3);
    const scale = new DOMMatrix(getComputedStyle(middle).transform).a;
    const seen = box(middle);
    expect(scale).toBeLessThan(0.6);
    // The clip of 2px is scaled too: what is left to see begins 2px behind the first end, and ends 2px before the last one.
    expect(seen.left + 2 * scale).toBeCloseTo(box(card.children[0]!).right + 2, 0);
    expect(seen.right - 2 * scale).toBeCloseTo(box(card.children[2]!).left - 2, 0);
  });

  it("forgets an element that left", () => {
    start();
    const page = find("page");
    followers.remove(page);
    toggle();
    expect(page.getAnimations()).toHaveLength(0);
    expect(followers.valueOf(page, "x")).toBeUndefined();
  });
});
