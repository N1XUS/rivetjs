import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addFades } from "../app-shell/fades.ts";
import { attachFingers, type PanelName } from "../app-shell/fingers.ts";
import { addFollowed } from "../app-shell/followed.ts";
import { attachGlance } from "../app-shell/glance.ts";
import { fillMore, pressOriginal, tuckLinks } from "../app-shell/more.ts";
import { addPanels } from "../app-shell/panels.ts";
import { createStage, type Stage } from "../app-shell/stage.ts";
import { attachStrip } from "../app-shell/strip.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

const STYLES = `
  .t-root { position: relative; width: 390px; height: 400px; overflow: hidden }
  .t-root [data-shell-menu] { position: absolute; inset: 0 auto 0 -290px; width: 290px; visibility: hidden }
  .t-root[data-menu] [data-shell-menu] { left: 0 }
  .t-root[data-menu] [data-shell-menu], .t-root [data-shell-menu][data-moving] { visibility: visible }
  .t-root [data-shell-aside] { position: absolute; inset: 0 -290px 0 auto; width: 290px }
  .t-root[data-aside] [data-shell-aside] { right: 0 }
  .t-root [data-shell-fade="dim"] { position: absolute; inset: 0; opacity: 0 }
  .t-root:is([data-menu], [data-aside]) [data-shell-fade="dim"] { opacity: 1 }
  .t-root[data-menu] [data-shell-strip] > :not([data-shell-corner]), .t-root:not([data-menu]) [data-name="open"] span { opacity: 0 }
  .t-root[data-scrolled]:not([data-menu]) #app span { opacity: 0 }
  .t-root[data-glance] [data-shell-menu] { left: 8px }
  .t-root [data-shell-rim] { position: absolute; inset: 0 auto 0 0; width: 10px }`;

describe("app-shell on a phone", () => {
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let stage: Stage;
  let cleanups: (() => void)[];
  const part = (name: string): HTMLElement => root.querySelector(`[data-shell-${name}]`)!;
  const left = (name: string): number => part(name).getBoundingClientRect().left - root.getBoundingClientRect().left;
  const isOpen = (panel: PanelName): boolean => root.hasAttribute(`data-${panel}`);
  const rested = async (): Promise<void> => {
    for (let i = 0; i < 120 && stage.film.isPlaying; i++) await frames(1);
    expect(stage.film.isPlaying).toBe(false);
  };
  /** Sends one event of a finger at a place, counted from the left of the shell. */
  function finger(type: string, x: number, target: EventTarget = window): void {
    const from = root.getBoundingClientRect();
    const place = { clientX: from.left + x, clientY: from.top + 200 };
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 2, isPrimary: true, pointerType: "touch", buttons: 1, ...place }),
    );
  }

  beforeEach(() => {
    style = document.createElement("style");
    style.textContent = STYLES;
    root = document.createElement("div");
    root.className = "t-root";
    root.innerHTML = `<header data-shell-strip><button data-shell-corner="menu">Menu</button><b data-shell-corner="menu" data-name="open"><span>Acme</span></b><b data-shell-corner="menu" id="app"><svg width="16" height="16"></svg><span>Harbour</span></b><i data-shell-title="scroll">Orders</i><button id="share">Share</button></header><main data-shell-page>Page<div id="wide" style="width:100px;overflow-x:auto"><p style="width:300px">Wide</p></div></main><i data-shell-fade="dim"></i><i data-shell-rim></i>
      <div data-shell-menu data-shell-follow="x">Menu</div><div data-shell-aside data-shell-follow="x">Aside</div>`;
    document.body.append(style, root);
    stage = createStage(root);
    addFollowed(root, stage);
    addPanels(root, stage, isOpen);
    const menu = () => isOpen("menu");
    const aside = () => isOpen("aside");
    addFades(
      root,
      stage,
      { words: () => true, menu, aside, menuOver: menu, asideOver: aside, asideOverBar: aside },
      { scrolled: () => (root.hasAttribute("data-scrolled") ? 48 : 0), isNarrow: () => true },
    );
    cleanups = [];
  });
  afterEach(() => {
    for (const clean of cleanups) clean();
    stage.film.destroy();
    root.remove();
    style.remove();
  });

  describe("fingers", () => {
    beforeEach(() => {
      const fingers = attachFingers(root, stage, {
        isOver: () => true,
        sideOf: (panel) => (panel === "menu" ? "left" : "right"),
        isOpen,
        setOpen: (panel, open) => void root.toggleAttribute(`data-${panel}`, open),
      });
      cleanups.push(() => fingers.destroy());
    });

    it("pulls the menu out of its edge, pixel by pixel", async () => {
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      expect(getComputedStyle(part("menu")).visibility).toBe("visible");
      finger("pointermove", 165);
      expect(left("menu")).toBeCloseTo(-145, 0);
      expect(Number(getComputedStyle(part("fade")).opacity)).toBeCloseTo(0.5, 1);
      finger("pointermove", 360);
      expect(left("menu")).toBeGreaterThan(0);
      expect(left("menu")).toBeLessThan(10);
      await pause(110);
      finger("pointerup", 360);
      expect(isOpen("menu")).toBe(true);
      await rested();
      expect(left("menu")).toBe(0);
    });

    it("fades what stands in the bar with the finger, and leaves the corner of the menu", async () => {
      const clear = (selector: string): number => Number(getComputedStyle(root.querySelector(selector)!).opacity);
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      finger("pointermove", 40);
      expect(clear("#share")).toBeGreaterThan(0.75);
      finger("pointermove", 97);
      expect(clear("#share")).toBeGreaterThan(0.45);
      expect(clear("#share")).toBeLessThan(0.65);
      expect(clear("[data-shell-corner]")).toBe(1);
      expect(clear("[data-name] span")).toBe(0);
      for (const x of [130, 160, 175, 190, 205, 220]) {
        finger("pointermove", x);
        expect(Math.min(clear("#share"), clear("[data-name] span")), `both seen at ${x} px`).toBe(0);
      }
      finger("pointermove", 250);
      expect(clear("#share")).toBe(0);
      expect(clear("[data-name] span")).toBeGreaterThan(0.4);
      finger("pointermove", 310);
      expect(clear("[data-name] span")).toBeGreaterThan(0.95);
      finger("pointermove", 60);
      expect(clear("#share")).toBeGreaterThan(0.6);
      finger("pointerup", 60);
      await rested();
      expect(clear("#share")).toBe(isOpen("menu") ? 0 : 1);
    });

    it("gives the name of the app its place back where the name of the page had taken it", async () => {
      const clear = (selector: string): number => Number(getComputedStyle(root.querySelector(selector)!).opacity);
      root.setAttribute("data-scrolled", "");
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      finger("pointermove", 97);
      expect(clear("#app span")).toBe(0);
      expect(clear("#app svg")).toBe(1);
      finger("pointermove", 250);
      expect(clear("#app span")).toBeGreaterThan(0.4);
      expect(clear("#app span")).toBeLessThan(0.95);
      finger("pointermove", 60);
      expect(clear("#app span")).toBe(0);
    });

    it("keeps the name of the app in sight while nothing has taken its place", async () => {
      finger("pointerdown", 10, part("page"));
      for (const x of [20, 97, 200, 310, 60]) {
        finger("pointermove", x);
        expect(Number(getComputedStyle(root.querySelector("#app span")!).opacity), `${x} px`).toBe(1);
      }
    });

    it("lets it go back when it was not pulled far, and shuts it with a flick", async () => {
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      finger("pointermove", 90);
      await pause(110);
      finger("pointerup", 90);
      expect(isOpen("menu")).toBe(false);
      await rested();
      expect(getComputedStyle(part("menu")).visibility).toBe("hidden");

      root.setAttribute("data-menu", "");
      stage.jump();
      finger("pointerdown", 300, part("page"));
      finger("pointermove", 290);
      await pause(16);
      finger("pointermove", 260);
      finger("pointerup", 255);
      expect(isOpen("menu")).toBe(false);
      await rested();
      expect(left("menu")).toBe(-290);
    });

    it("takes the other panel from the other side", async () => {
      finger("pointerdown", 380, part("page"));
      finger("pointermove", 370);
      finger("pointermove", 80);
      expect(left("aside")).toBeCloseTo(100, 0);
      finger("pointerup", 80);
      await rested();
      expect(isOpen("aside")).toBe(true);
      expect(isOpen("menu")).toBe(false);
    });

    it("leaves the middle of the page and what scrolls sideways alone", () => {
      finger("pointerdown", 200, part("page"));
      finger("pointermove", 300);
      expect(isOpen("menu")).toBe(false);
      finger("pointerup", 300);
      finger("pointerdown", 10, root.querySelector("#wide p")!);
      finger("pointermove", 100);
      expect(isOpen("menu")).toBe(false);
      finger("pointerup", 100);
    });
  });

  it("shows a hidden menu while the pointer is at the edge or in it", async () => {
    const glance = attachGlance(root, stage, { isAway: () => !isOpen("menu"), isBusy: () => false });
    cleanups.push(() => glance.destroy());
    const enter = (name: string, type: string, pointerType = "mouse"): boolean => part(name).dispatchEvent(new PointerEvent(type, { pointerType }));
    enter("rim", "pointerenter", "touch");
    expect(root.hasAttribute("data-glance")).toBe(false);
    enter("rim", "pointerenter");
    await rested();
    expect(left("menu")).toBe(8);
    enter("rim", "pointerleave");
    enter("menu", "pointerenter");
    await pause(200);
    expect(root.hasAttribute("data-glance")).toBe(true);
    enter("menu", "pointerleave");
    await pause(200);
    expect(root.hasAttribute("data-glance")).toBe(false);
  });

  it("tucks links without room into More and brings them back", () => {
    const nav = document.createElement("nav");
    nav.style.cssText = "display:flex;width:300px;position:relative;overflow:hidden";
    nav.innerHTML = `<style>nav [data-tucked],nav [data-empty]{display:none}</style>${[1, 2, 3, 4].map((id) => `<a data-shell-item id="l${id}" style="flex:none;width:80px">${id}</a>`).join("")}<b data-shell-more data-shell-item style="flex:none;width:60px">More</b>`;
    root.append(nav);
    const tucked = (): string[] => [...nav.querySelectorAll("[data-tucked]")].map((link) => link.id);
    expect(tuckLinks(nav)).toBe(true);
    // 240 of three links and 60 of More are exactly the room.
    expect(tucked()).toEqual(["l4"]);
    nav.style.width = "299px";
    tuckLinks(nav);
    expect(tucked()).toEqual(["l3", "l4"]);
    nav.style.width = "320px";
    expect(tuckLinks(nav)).toBe(true);
    expect(tucked()).toEqual([]);
    expect(nav.querySelector("[data-shell-more]")!.hasAttribute("data-empty")).toBe(true);
    expect(tuckLinks(nav)).toBe(false);
  });

  it("copies the tucked links into More; a press on a copy is a press on its link, and pages fold in the copy", () => {
    const list = document.createElement("nav");
    list.setAttribute("data-shell-nav", "");
    list.innerHTML = `<ul><li data-shell-item><a href="#one">One</a></li>
      <li data-shell-item data-tucked data-open><button id="two" aria-expanded="false">Two</button><div data-shell-branch><a href="#three" id="three">Three</a></div></li></ul>
      <ul><li data-shell-item data-shell-more><button>More</button><div data-shell-branch><ul data-shell-more-list></ul></div></li></ul>`;
    root.append(list);
    const pressed: string[] = [];
    for (const id of ["two", "three"]) list.querySelector(`#${id}`)!.addEventListener("click", (event) => (event.preventDefault(), pressed.push(id)));
    const more = list.querySelector<HTMLElement>("[data-shell-more]")!;
    fillMore(more);
    fillMore(more);
    const copies = more.querySelector("[data-shell-more-list]")!;
    expect(copies.children).toHaveLength(1);
    expect(copies.querySelector("[id], [data-tucked]")).toBe(null);
    const answered: boolean[] = [];
    copies.addEventListener("click", (event) => answered.push(pressOriginal(event as MouseEvent)));
    const link = copies.querySelector<HTMLElement>("a")!;
    link.click();
    expect(pressed).toEqual(["three"]);
    const fold = copies.querySelector<HTMLElement>("button")!;
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    fold.click();
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    expect(copies.children[0]!.hasAttribute("data-open")).toBe(false);
    expect(pressed).toEqual(["three"]);
    expect(answered).toEqual([true, true]);
  });

  describe("bar on scroll", () => {
    let scroller: HTMLElement;
    let bar: HTMLElement;
    const up = (): number => root.getBoundingClientRect().top - bar.getBoundingClientRect().top;
    /** Scrolls to a place and lets the event arrive. */
    async function scrollTo(y: number): Promise<void> {
      scroller.scrollTop = y;
      await frames(2);
    }

    beforeEach(() => {
      bar = document.createElement("header");
      bar.style.cssText = "position:absolute;inset:0 0 auto;height:56px";
      scroller = document.createElement("div");
      scroller.style.cssText = "position:absolute;inset:0;overflow:auto";
      scroller.innerHTML = `<div style="height:2000px"></div>`;
      root.append(scroller, bar);
      const strip = attachStrip(bar, { root, scroller, stage, companions: () => [], isHeld: () => isOpen("menu") });
      cleanups.push(() => strip.destroy());
    });

    it("leaves with the page and settles at the nearer end", async () => {
      bar.setAttribute("data-when-scrolled", "hide");
      await scrollTo(20);
      expect(up()).toBe(20);
      await scrollTo(200);
      expect(up()).toBe(56);
      expect(root.hasAttribute("data-strip-away")).toBe(true);
      await scrollTo(180);
      expect(up()).toBe(36);
      await pause(480);
      expect(up()).toBe(56);
      await scrollTo(140);
      expect(up()).toBe(16);
      await pause(480);
      expect(up()).toBe(0);
      expect(bar.style.translate).toBe("");
    });

    it("takes its ground and the links in it along", async () => {
      const ground = root.appendChild(document.createElement("div"));
      cleanups.push(attachStrip(bar, { root, scroller, stage, companions: () => [ground], isHeld: () => false }).destroy);
      bar.setAttribute("data-when-scrolled", "hide");
      await scrollTo(30);
      expect(ground.style.translate).toBe("0px -30px");
    });

    it("catches up with a scroll that was over before it was there", async () => {
      await scrollTo(200);
      const late = attachStrip(bar, { root, scroller, stage, companions: () => [], isHeld: () => false });
      cleanups.push(() => late.destroy());
      late.catchUp();
      expect(up()).toBe(0);
      bar.setAttribute("data-when-scrolled", "hide");
      late.catchUp();
      expect(root.hasAttribute("data-strip-away")).toBe(true);
      expect(up()).toBeLessThan(56);
      await pause(400);
      expect(up()).toBe(56);
    });

    it("stays while it is held, and in every other mode", async () => {
      bar.setAttribute("data-when-scrolled", "hide");
      root.setAttribute("data-menu", "");
      await scrollTo(200);
      expect(up()).toBe(0);
      root.removeAttribute("data-menu");
      bar.setAttribute("data-when-scrolled", "stay");
      await scrollTo(400);
      expect(up()).toBe(0);
    });

    it("tells once when the page is read, with some play between", async () => {
      bar.setAttribute("data-when-scrolled", "float");
      await scrollTo(30);
      expect(root.hasAttribute("data-read")).toBe(false);
      await scrollTo(40);
      expect(root.hasAttribute("data-read")).toBe(true);
      await scrollTo(12);
      expect(root.hasAttribute("data-read")).toBe(true);
      await scrollTo(6);
      expect(root.hasAttribute("data-read")).toBe(false);
    });
  });
});
