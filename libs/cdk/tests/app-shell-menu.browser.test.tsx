import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addBranches, BRANCH_SPRING } from "../app-shell/branches.ts";
import { addFades } from "../app-shell/fades.ts";
import { addFollowed } from "../app-shell/followed.ts";
import { addMarks, MARK_SPRING, type Marks } from "../app-shell/marks.ts";
import { createStage, type Stage } from "../app-shell/stage.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });

/** A menu whose stylesheet alone says what is out: closed branches, and all of them beside the icons, take no place. */
const STYLES = `
  .m-root { position: relative; width: 240px }
  .m-root ul { margin: 0; padding: 0; list-style: none }
  .m-root li { position: relative }
  .m-root [data-shell-row] { display: block; height: 36px }
  .m-root [data-shell-branch] { display: none; overflow: hidden }
  .m-root:not([data-closed]) li[data-open] > [data-shell-branch], .m-root [data-shell-branch][data-moving] { display: block }
  .m-root[data-closed] [data-shell-fade] { opacity: 0 }
  .m-root[data-closed] { width: 40px }
  .m-root [data-shell-box] { position: absolute; inset-inline-start: 0; visibility: hidden }
  .m-root [data-shell-box][data-on] { visibility: visible }
  .m-root [data-shell-box] > i { position: absolute; top: 0; height: 100%; transform-origin: 0 0 }
  .m-root [data-shell-box] > :nth-child(1) { left: 0; width: 12px }
  .m-root [data-shell-box] > :nth-child(2) { left: 12px; right: 12px }
  .m-root [data-shell-box] > :nth-child(3) { right: 0; width: 12px }`;

/** Writes an item with its row and, if there are any, its pages. */
const item = (name: string, pages = "", isOpen = false): string =>
  `<li id="${name}" data-shell-item data-shell-follow="y"${isOpen ? " data-open" : ""}><a data-shell-row><span data-shell-fade="words">${name}</span></a>${
    pages ? `<div data-shell-branch><ul>${pages}</ul></div>` : ""
  }</li>`;

/** Writes a mark with its three pieces. */
const box = (kind: string): string => `<i data-shell-box="${kind}" aria-hidden="true">${'<i data-shell-follow="x y width"></i>'.repeat(3)}</i>`;

describe("app-shell menu", () => {
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let stage: Stage;
  let marks: Marks;
  const find = (name: string): HTMLElement => root.querySelector(`#${name}`)!;
  const top = (name: string): number => find(name).getBoundingClientRect().top - root.getBoundingClientRect().top;
  const branch = (name: string): HTMLElement => find(name).querySelector("[data-shell-branch]")!;
  const rested = async (): Promise<void> => {
    for (let i = 0; i < 120 && stage.film.isPlaying; i++) await frames(1);
    expect(stage.film.isPlaying).toBe(false);
  };

  /** Opens or closes an item the way an app does it, by its attribute. */
  function toggle(name: string): void {
    find(name).toggleAttribute("data-open");
    stage.play(BRANCH_SPRING);
  }

  beforeEach(() => {
    style = document.createElement("style");
    style.textContent = STYLES;
    root = document.createElement("div");
    root.className = "m-root";
    const cities = item("lviv") + item("kyiv");
    root.innerHTML = `<ul>${item("home")}${item("customers", item("cafes", cities) + item("hotels"))}${item("orders")}</ul>${box("hover")}${box("current")}`;
    document.body.append(style, root);
    stage = createStage(root);
    addFollowed(root, stage);
    addBranches(root, stage);
    marks = addMarks(root, stage)!;
    const no = () => false;
    addFades(root, stage, { words: () => !root.hasAttribute("data-closed"), menu: no, aside: no, menuOver: no, asideOver: no, asideOverBar: no });
  });

  afterEach(() => {
    marks.destroy();
    stage.film.destroy();
    root.remove();
    style.remove();
  });

  it("slides pages out from under their row and moves the rows below by the same amount", async () => {
    expect(top("orders")).toBe(72);
    toggle("customers");
    expect(top("orders")).toBeCloseTo(72, 0);
    let seen = 0;
    for (let i = 0; i < 90 && stage.film.isPlaying; i++) {
      await frames(1);
      const cut = branch("customers").getBoundingClientRect().bottom - root.getBoundingClientRect().top;
      // The cut edge of the branch and the next row are one line, all the way.
      expect(Math.abs(cut - top("orders"))).toBeLessThan(0.6);
      if (top("orders") > 80 && top("orders") < 136) seen++;
    }
    expect(seen).toBeGreaterThan(3);
    expect(top("orders")).toBe(144);
    expect(root.querySelectorAll("[data-moving]")).toHaveLength(0);
    for (const element of root.querySelectorAll<HTMLElement>("ul *")) expect(element.getAttribute("style") || "").toBe("");
  });

  it("closes the same way and can turn around", async () => {
    toggle("customers");
    await rested();
    toggle("customers");
    await frames(6);
    const between = top("orders");
    expect(between).toBeLessThan(144);
    expect(between).toBeGreaterThan(72);
    toggle("customers");
    expect(Math.abs(top("orders") - between)).toBeLessThan(2);
    await rested();
    expect(top("orders")).toBe(144);
  });

  it("opens a branch inside a branch", async () => {
    toggle("customers");
    await rested();
    toggle("cafes");
    await frames(5);
    expect(top("hotels") - top("cafes")).toBeGreaterThan(36);
    expect(Math.abs(top("orders") - top("hotels") - 36)).toBeLessThan(0.6);
    await rested();
    expect(top("orders")).toBe(216);
  });

  it("shows pages that were out already without a way, once the panel beside the icons has them", async () => {
    style.textContent += ` .m-root [data-shell-branch][data-flyout], .m-root [data-flyout] li[data-open] > [data-shell-branch] { display: block }`;
    toggle("cafes");
    toggle("customers");
    await rested();
    root.setAttribute("data-closed", "");
    stage.play();
    await rested();
    branch("customers").setAttribute("data-flyout", "");
    stage.play();
    expect(branch("cafes").hasAttribute("data-moving")).toBe(false);
    expect(branch("cafes").getAnimations({ subtree: true })).toEqual([]);
    // What is opened in there by hand still comes out from under its row.
    toggle("cafes");
    await rested();
    toggle("cafes");
    expect(branch("cafes").getAttribute("data-moving")).toBe("in");
    await rested();
  });

  it("slides pages back under their row, cut where the rows below are", async () => {
    toggle("customers");
    await rested();
    const pages = branch("customers");
    const words = pages.firstElementChild!;
    const start = words.getBoundingClientRect().top;
    toggle("customers");
    let seen = 0;
    for (let i = 0; i < 90 && stage.film.isPlaying; i++) {
      await frames(1);
      if (!stage.film.isPlaying) break;
      const box = pages.getBoundingClientRect();
      expect(Math.abs(box.bottom - root.getBoundingClientRect().top - top("orders"))).toBeLessThan(0.6);
      expect(words.getBoundingClientRect().top).toBeCloseTo(start, 0);
      if (box.top < start - 5 && box.bottom > start + 5) seen++;
    }
    expect(seen).toBeGreaterThan(3);
    expect(top("orders")).toBe(72);
    for (const element of root.querySelectorAll<HTMLElement>("ul *")) expect(element.getAttribute("style") || "").toBe("");
  });

  it("folds with the edge of the menu, and the words go with it", async () => {
    toggle("customers");
    await rested();
    const words = find("home").querySelector("span")!;
    const hand = stage.scrub(() => root.setAttribute("data-closed", ""));
    expect(top("orders")).toBeCloseTo(144, 0);
    expect(getComputedStyle(words).opacity).toBe("1");
    hand.to(0.5);
    expect(top("orders")).toBeCloseTo(108, 0);
    expect(Number(getComputedStyle(words).opacity)).toBeCloseTo((0.5 - 0.11) / 0.54, 1);
    hand.release(0);
    await rested();
    expect(top("orders")).toBe(72);
    expect(getComputedStyle(words).opacity).toBe("0");
    expect(words.style.opacity).toBe("");
  });

  it("takes in rows that came later and forgets those that left", async () => {
    root.firstElementChild!.insertAdjacentHTML("beforeend", item("late"));
    find("home").remove();
    stage.jump();
    toggle("customers");
    await frames(4);
    expect(top("late") - top("orders")).toBeCloseTo(36, 0);
    await rested();
    expect(top("late")).toBe(144);
  });

  describe("marks", () => {
    const mark = (kind: string): HTMLElement => root.querySelector(`[data-shell-box="${kind}"]`)!;
    /** Where a mark is seen, from the first of its pieces to the last. */
    const seen = (kind: string): { top: number; left: number; right: number } => {
      const from = root.getBoundingClientRect();
      const [start, , end] = [...mark(kind).children].map((piece) => piece.getBoundingClientRect());
      return { top: start!.top - from.top, left: start!.left - from.left, right: end!.right - from.left };
    };
    const isOn = (kind: string): boolean => mark(kind).hasAttribute("data-on");
    const row = (name: string): HTMLElement => find(name).querySelector("[data-shell-row]")!;
    const over = (name: string): boolean => row(name).dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    /** Opens a page the way an app does it, by the attribute of its row. */
    function open(name: string): void {
      root.querySelector("[aria-current]")?.removeAttribute("aria-current");
      row(name).setAttribute("aria-current", "page");
      marks.travel();
      stage.play(MARK_SPRING);
    }

    it("travels to the row of the open page", async () => {
      open("home");
      await rested();
      expect(seen("current")).toEqual({ top: 0, left: 0, right: 240 });
      open("orders");
      expect(seen("current").top).toBeCloseTo(0, 0);
      await frames(4);
      expect(seen("current").top).toBeGreaterThan(5);
      await rested();
      expect(seen("current").top).toBe(72);
    });

    it("goes to the parent when its branch closes, and shrinks with the menu", async () => {
      toggle("customers");
      open("hotels");
      await rested();
      expect(seen("current").top).toBe(108);
      const hand = stage.scrub(() => root.setAttribute("data-closed", ""));
      hand.to(0.5);
      const half = seen("current");
      expect(half.top).toBeCloseTo((108 + 36) / 2, 0);
      expect(half.right).toBeCloseTo(140, 0);
      hand.release(0);
      await rested();
      expect(seen("current")).toEqual({ top: 36, left: 0, right: 40 });
    });

    it("never lights the grey under the open page, and lets it fade where it was", async () => {
      open("home");
      await rested();
      await new Promise((done) => setTimeout(done, 300));
      over("orders");
      expect(isOn("hover")).toBe(true);
      expect(seen("hover").top).toBe(72);
      over("home");
      expect(isOn("hover")).toBe(false);
      const ghosts = [...root.querySelectorAll<HTMLElement>('[data-shell-box="hover"]')].slice(1);
      expect(ghosts).toHaveLength(1);
      expect(ghosts[0]!.getAnimations()).toHaveLength(1);
      await new Promise((done) => setTimeout(done, 300));
      expect(root.querySelectorAll('[data-shell-box="hover"]')).toHaveLength(1);
    });

    it("steps aside while the other mark travels", async () => {
      open("home");
      await new Promise((done) => setTimeout(done, 320));
      over("customers");
      expect(isOn("hover")).toBe(true);
      open("orders");
      expect(isOn("hover")).toBe(false);
      await new Promise((done) => setTimeout(done, 320));
      expect(isOn("hover")).toBe(true);
      expect(seen("hover").top).toBe(36);
    });

    it("stays where it is in the gap between two pages, and comes from the page before", async () => {
      toggle("customers");
      await rested();
      over("cafes");
      await rested();
      find("cafes").parentElement!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      expect(isOn("hover")).toBe(true);
      expect(stage.film.isPlaying).toBe(false);
      expect(seen("hover").top).toBe(72);
      over("hotels");
      expect(seen("hover").top).toBeCloseTo(72, 0);
      await rested();
      expect(seen("hover").top).toBe(108);
    });

    it("tells rows that the grey is its own, and stays at the row whose pages stand beside the icons", async () => {
      expect(root.hasAttribute("data-aimed")).toBe(false);
      over("customers");
      expect(root.hasAttribute("data-aimed")).toBe(true);
      toggle("customers");
      await rested();
      branch("customers").setAttribute("data-flyout", "");
      over("hotels");
      await rested();
      expect(seen("hover").top).toBe(36);
      root.dispatchEvent(new PointerEvent("pointerleave"));
      expect(root.hasAttribute("data-aimed")).toBe(false);
    });

    it("stays at the row whose pages stand beside the icons while one of them is open", async () => {
      toggle("customers");
      open("hotels");
      root.setAttribute("data-closed", "");
      stage.play();
      await rested();
      branch("customers").setAttribute("data-flyout", "");
      branch("customers").style.display = "block";
      stage.play();
      await rested();
      expect(seen("current").top).toBe(36);
    });

    it("lies under its row from right to left too", async () => {
      root.dir = "rtl";
      Object.assign(row("orders").style, { position: "relative", marginInlineStart: "8px", width: "100px" });
      open("orders");
      await rested();
      expect(seen("current")).toEqual({ top: 72, left: 132, right: 232 });
    });

    it("does not light up under a finger", () => {
      row("orders").dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "touch" }));
      expect(isOn("hover")).toBe(false);
    });
  });
});
