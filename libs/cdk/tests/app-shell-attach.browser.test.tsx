import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachAppShell, type AppShellController, type AppShellOptions } from "../app-shell/index.ts";

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** The smallest stylesheet with every state in it, the way `@rivetjs/ui` writes its own. */
const STYLES = `
  .a-host { container-type: inline-size; width: 1100px }
  .a-host * { box-sizing: border-box; margin: 0 }
  .a-root { --shell-menu-width: 240px; --shell-menu-usual: 240px; --shell-menu-closed: 56px; --shell-menu-min: 176px; --w: 56px;
    position: relative; height: 500px; overflow: hidden }
  .a-root[data-collapsible="offcanvas"] { --shell-menu-closed: 0px; --w: 0px }
  .a-root[data-open], .a-root[data-collapsible="none"] { --w: var(--shell-menu-width) }
  .a-root[data-links="top"] { --w: 0px }
  .a-root [data-shell-strip] { position: absolute; inset: 0 0 auto; height: 56px; z-index: 1 }
  .a-root [data-shell-page] { position: absolute; inset: 56px 0 0 var(--w); overflow: auto }
  .a-root [data-shell-menu] { position: absolute; inset: 56px auto 0 0; width: var(--shell-menu-width) }
  .a-root [data-shell-menu-inner] { position: absolute; inset: 0 auto 0 0; width: var(--shell-menu-width) }
  .a-root:not([data-open], [data-links="top"], [data-glance])[data-collapsible="offcanvas"] [data-shell-menu]:not([data-moving]) { visibility: hidden }
  .a-root[data-links="top"] [data-shell-menu] { inset: 8px 60px auto 200px; width: auto; z-index: 2 }
  .a-root[data-links="top"] [data-shell-menu-inner] { position: static; width: auto }
  .a-root[data-links="top"] ul:not(ul ul) { display: flex } .a-root[data-links="top"] li { flex: none }
  .a-root ul { list-style: none; padding: 0 } .a-root [data-shell-row] { display: flex; height: 36px; width: 100% }
  .a-root [data-shell-branch] { display: none } .a-root[data-open] [data-shell-item][data-open] > [data-shell-branch] { display: block }
  .a-root[data-open] [data-shell-item][data-open] > [data-shell-branch][data-moving="in"] { display: block }
  .a-root [data-shell-branch][data-flyout] { display: block; position: fixed; width: 180px; z-index: 9 }
  .a-root:not([data-open], [data-links="top"])[data-collapsible="icon"] [data-shell-fade="words"] { opacity: 0 }
  .a-root [data-shell-flyout] { position: fixed; padding: 6px; visibility: hidden } .a-root [data-shell-flyout][data-on] { visibility: visible }
  .a-root [data-tucked], .a-root [data-empty], .a-root:not([data-links="top"]) [data-shell-more] { display: none }
  .a-root [data-shell-aside] { position: absolute; inset: 56px 0 0 auto; width: 290px }
  .a-root:not([data-aside], [data-phone-aside]) [data-shell-aside]:not([data-moving]) { visibility: hidden }
  .a-root [data-shell-fade="dim"] { position: absolute; inset: 0; opacity: 0; pointer-events: none }
  @container (max-width: 767.98px) {
    .a-root { --w: 0px !important }
    .a-root [data-shell-menu] { left: -240px; z-index: 5 } .a-root[data-phone-open] [data-shell-menu] { left: 0 }
    .a-root:not([data-phone-open]) [data-shell-menu]:not([data-moving]) { visibility: hidden }
    .a-root [data-shell-aside] { right: -290px; z-index: 5 } .a-root[data-phone-aside] [data-shell-aside] { right: 0; visibility: visible }
    .a-root:is([data-phone-open], [data-phone-aside]) [data-shell-fade="dim"] { opacity: 1; pointer-events: auto; z-index: 4 }
  }`;

const row = (id: string, more = ""): string => `<a data-shell-row id="${id}" href="#${id}" ${more}><b data-shell-fade="words">Page ${id}</b></a>`;
const MARKUP = `<div class="a-root" data-collapsible="icon" data-open>
  <header data-shell-strip><button data-shell-trigger="menu" id="menu-button">Menu</button><button data-shell-trigger="aside">Details</button></header>
  <main data-shell-page data-shell-scroller data-shell-follow="x"><p>Text</p></main>
  <i data-shell-edge="menu" tabindex="0" style="position:absolute;inset:56px auto 0 234px;width:12px"></i>
  <i data-shell-rim style="position:absolute;inset:56px auto 0 0;width:10px"></i>
  <div data-shell-fade="dim"></div>
  <div data-shell-menu data-shell-follow="x"><div data-shell-menu-inner data-shell-follow="x"><nav data-shell-nav style="position:relative">
    <i data-shell-box="current"><i data-shell-follow="x y width"></i></i><i data-shell-box="hover"><i data-shell-follow="x y width"></i></i>
    <ul><li data-shell-item data-shell-follow="y">${row("home", 'aria-current="page"')}</li>
      <li data-shell-item data-shell-follow="y"><button data-shell-row id="teams" aria-expanded="false"><b data-shell-fade="words">Teams</b></button>
        <div data-shell-branch><ul><li data-shell-item data-shell-follow="y">${row("red")}</li><li data-shell-item data-shell-follow="y">${row("blue")}</li></ul></div></li>
      <li data-shell-item data-shell-follow="y">${row("orders")}</li><li data-shell-item data-shell-more><button data-shell-row id="more"><b data-shell-fade="words">More</b></button></li></ul></nav>
    <ul><li data-shell-item><button data-shell-row id="person"><span class="avatar">KH</span><span>Kim Hall</span></button></li></ul></div></div>
  <aside data-shell-aside data-shell-follow="x"><button id="in-aside">Close</button></aside>
  <div data-shell-flyout><b data-shell-flyout-name></b></div></div>`;

describe("app-shell", () => {
  let host: HTMLElement;
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let shell: AppShellController;
  let calls: string[];
  let named: string | undefined;
  const byId = (id: string): HTMLElement => root.querySelector(`#${id}`)!;
  const part = (name: string): HTMLElement => root.querySelector(`[data-shell-${name}]`)!;
  const left = (element: HTMLElement): number => element.getBoundingClientRect().left - root.getBoundingClientRect().left;
  /** What stands beside an icon: the name the page was asked to show, or the panel with pages. */
  const flyout = (): string | null => named ?? (part("flyout").hasAttribute("data-on") ? part("flyout-name").textContent : null);
  /** Waits until nothing in the shell moves any more; the first picture of a change comes a frame after it. */
  async function rested(): Promise<void> {
    const frame = (): Promise<number> => new Promise((done) => requestAnimationFrame(done));
    await frame();
    for (let i = 0; i < 200 && root.getAnimations({ subtree: true }).length; i++) await frame();
    await frame();
    await frame();
    expect(root.getAnimations({ subtree: true })).toEqual([]);
  }
  /** Moves a mouse onto an element. */
  const hover = (element: HTMLElement): boolean => element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));

  /** Attaches the shell to a host of a width. */
  function start(width = 1100, options: AppShellOptions = {}): void {
    host.style.width = `${width}px`;
    shell = attachAppShell(root, {
      onOpenChange: (panel, isOpen, isOver) => void calls.push(`${panel} ${isOpen} ${isOver}`),
      onName: (item, name) => void (named = item && name),
      ...options,
    });
  }

  beforeEach(() => {
    calls = [];
    named = undefined;
    style = document.createElement("style");
    style.textContent = STYLES;
    host = document.createElement("div");
    host.className = "a-host";
    host.innerHTML = MARKUP;
    document.body.append(style, host);
    root = host.firstElementChild as HTMLElement;
  });
  afterEach(() => {
    shell.destroy();
    host.remove();
    style.remove();
  });

  it("shuts with a way, and leaves nothing on the page at rest", async () => {
    start();
    await pause(50);
    shell.toggle("menu");
    expect(root.hasAttribute("data-open")).toBe(false);
    expect(left(part("page"))).toBeGreaterThan(200);
    expect(calls).toEqual(["menu false false"]);
    await rested();
    expect(left(part("page"))).toBe(56);
    expect(part("page").getAttribute("style") ?? "").toBe("");
    expect(byId("home").querySelector("b")!.style.opacity).toBe("");
    expect(root.getAnimations({ subtree: true })).toEqual([]);
  });

  it("plays the very first change as well, made in the task that attached it", async () => {
    start();
    shell.toggle("menu");
    await pause(60);
    expect(left(part("page"))).toBeGreaterThan(100);
    await rested();
    expect(left(part("page"))).toBe(56);
  });

  it("casts no shade while panels that stand beside the page move", async () => {
    root.setAttribute("data-aside", "");
    start();
    const dim = root.querySelector('[data-shell-fade="dim"]')!;
    const shades: string[] = [];
    for (const _ of ["shut", "open"]) {
      shell.toggle("menu");
      for (let frame = 0; frame < 12; frame++) {
        await new Promise(requestAnimationFrame);
        shades.push(getComputedStyle(dim).opacity);
      }
      await rested();
    }
    expect([...new Set(shades)]).toEqual(["0"]);
  });

  it("gives a branch back when its way is cut short by another width", async () => {
    start();
    const item = root.querySelector("[data-shell-branch]")!.closest<HTMLElement>("[data-shell-item]")!;
    const branch = item.querySelector<HTMLElement>("[data-shell-branch]")!;
    item.setAttribute("data-open", "");
    await pause(50);
    await rested();
    item.removeAttribute("data-open");
    await pause(50);
    expect(branch.dataset.moving).toBe("out");
    host.style.width = "1000px";
    await pause(50);
    await rested();
    expect(branch.hasAttribute("data-moving")).toBe(false);
    expect(branch.offsetHeight).toBe(0);
  });

  it("plays a change that an app makes by itself, without a call back", async () => {
    start();
    await pause(50);
    root.removeAttribute("data-open");
    await new Promise((done) => requestAnimationFrame(done));
    expect(left(part("page"))).toBeGreaterThan(150);
    expect(calls).toEqual([]);
    await rested();
    expect(left(part("page"))).toBe(56);
  });

  it("shows names and pages beside the icons", async () => {
    root.removeAttribute("data-open");
    start();
    hover(byId("orders"));
    expect(flyout()).toBeNull();
    await pause(120);
    expect(flyout()).toBe("Page orders");
    hover(byId("teams"));
    await pause(120);
    expect(flyout()).toBe("Teams");
    expect(byId("teams").getAttribute("aria-expanded")).toBe("true");
    await pause(260);
    const [ground, page] = [part("flyout"), byId("red")].map((element) => element.getBoundingClientRect());
    expect(page!.top).toBeGreaterThan(ground!.top);
    expect(page!.bottom).toBeLessThan(ground!.bottom);
    expect(ground!.left).toBeCloseTo(byId("teams").getBoundingClientRect().right + 12, 0);
    root.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    await pause(500);
    expect(flyout()).toBeNull();
    expect(byId("teams").getAttribute("aria-expanded")).toBe("false");
    expect(byId("red").closest<HTMLElement>("[data-shell-branch]")!.hasAttribute("data-flyout")).toBe(false);
  });

  describe("the way of the pages out of their row", () => {
    /** Opens the pages beside the icons and hands back the ground with its animations stopped. */
    function openTeams(): HTMLElement {
      root.removeAttribute("data-open");
      start();
      byId("teams").click();
      return part("flyout");
    }
    /** Shows the way as it is after some ms. */
    const showAt = (ms: number): void => root.getAnimations({ subtree: true }).forEach((motion) => (motion.pause(), (motion.currentTime = ms)));
    const branch = (): HTMLElement => byId("red").closest<HTMLElement>("[data-shell-branch]")!;

    it("begins at the edge of the row, small, and ends at its full size", async () => {
      const ground = openTeams();
      const row = byId("teams").getBoundingClientRect();
      showAt(0);
      const first = ground.getBoundingClientRect();
      showAt(40);
      const next = ground.getBoundingClientRect();
      root.getAnimations({ subtree: true }).forEach((motion) => motion.finish());
      const last = ground.getBoundingClientRect();
      expect(first.left).toBeLessThan(row.right + 6);
      expect(first.width).toBeLessThan(last.width * 0.7);
      expect(first.height).toBeLessThan(last.height * 0.7);
      expect(next.width).toBeGreaterThan(first.width);
      expect(next.width).toBeLessThan(last.width);
      expect(last.left).toBeCloseTo(row.right + 12, 0);
    });

    it("keeps the pages inside the ground, and their words where they will stand", () => {
      const ground = openTeams();
      for (const ms of [0, 30, 60, 100]) {
        showAt(ms);
        const [box, pages] = [ground, branch()].map((element) => element.getBoundingClientRect());
        // The pages are cut by their own box, whose far corner travels with that of the ground.
        expect(pages!.right).toBeLessThan(box!.right + 1);
        expect(pages!.bottom).toBeLessThan(box!.bottom + 1);
      }
    });

    it("takes pages that get more meanwhile at the end of the way, and shows none of them below the ground", async () => {
      const ground = openTeams();
      await pause(50);
      const list = branch().firstElementChild as HTMLElement;
      const [size, light] = [ground.getBoundingClientRect().height, Number(getComputedStyle(branch()).opacity)];
      list.style.paddingBottom = "40px";
      byId("red").parentElement!.toggleAttribute("data-open");
      await Promise.resolve();
      expect(Math.abs(ground.getBoundingClientRect().height - size)).toBeLessThan(2);
      expect(Math.abs(Number(getComputedStyle(branch()).opacity) - light)).toBeLessThan(0.3);
      for (let i = 0; i < 60 && ground.getAnimations().length; i++) {
        expect(branch().getBoundingClientRect().bottom).toBeLessThan(ground.getBoundingClientRect().bottom + 1);
        await pause(16);
      }
      expect(ground.getBoundingClientRect().bottom - branch().getBoundingClientRect().bottom).toBeCloseTo(6, 0);
    });

    it("goes back into the row, turns round halfway without a jump, and leaves nothing behind", async () => {
      const ground = openTeams();
      await rested();
      const full = ground.offsetWidth;
      byId("teams").click();
      expect(branch().hasAttribute("data-flyout")).toBe(true);
      await pause(50);
      const before = ground.getBoundingClientRect().width;
      expect(before).toBeLessThan(full);
      byId("teams").click();
      showAt(0);
      expect(Math.abs(ground.getBoundingClientRect().width - before)).toBeLessThan(full * 0.25);
      root.getAnimations({ subtree: true }).forEach((motion) => motion.play());
      await pause(400);
      expect(ground.getBoundingClientRect().width).toBeCloseTo(full, 0);
      byId("teams").click();
      await pause(320);
      expect(flyout()).toBeNull();
      expect(branch().hasAttribute("data-flyout")).toBe(false);
      expect([branch().style.overflow, branch().style.pointerEvents, ground.style.overflow]).toEqual(["", "", ""]);
    });
  });

  describe("the panel beside the icons", () => {
    /** Moves a mouse to a place of the screen, a few pixels at a time, the way a hand does. */
    async function glide(from: readonly [number, number], to: readonly [number, number], ms: number): Promise<void> {
      const steps = Math.round(ms / 16);
      let last: Element | null = null;
      for (let i = 0; i <= steps; i++) {
        const [clientX, clientY] = [0, 1].map((axis) => from[axis]! + ((to[axis]! - from[axis]!) * i) / steps) as [number, number];
        const under = document.elementFromPoint(clientX, clientY)!;
        const init = { bubbles: true, pointerType: "mouse", clientX, clientY };
        if (under !== last) under.dispatchEvent(new PointerEvent("pointerover", init));
        under.dispatchEvent(new PointerEvent("pointermove", init));
        last = under;
        await pause(16);
      }
    }
    const middle = (element: Element): [number, number] => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return [left + width / 2, top + height / 2];
    };
    /** Gives "blue" two pages of its own, out or not. */
    function nest(isOpen: boolean): HTMLElement {
      style.textContent += ` .a-root [data-flyout] [data-shell-item][data-open] > [data-shell-branch], .a-root [data-flyout] [data-shell-branch][data-moving] { display: block }`;
      const item = byId("blue").parentElement!;
      item.insertAdjacentHTML(
        "beforeend",
        `<div data-shell-branch id="inner"><ul><li data-shell-item data-shell-follow="y">${row("navy")}</li><li data-shell-item data-shell-follow="y">${row("sky")}</li></ul></div>`,
      );
      item.toggleAttribute("data-open", isOpen);
      return item;
    }

    it("gets taller and shorter with the pages in it, in every picture", async () => {
      root.removeAttribute("data-open");
      const item = nest(false);
      start();
      hover(byId("teams"));
      await pause(120);
      await rested();
      const ground = part("flyout");
      const small = ground.offsetHeight;
      for (const [name, height] of [
        ["out", small + 72],
        ["in", small],
      ] as const) {
        const before = ground.getBoundingClientRect().height;
        item.toggleAttribute("data-open");
        await Promise.resolve();
        expect(Math.abs(ground.getBoundingClientRect().height - before), name).toBeLessThan(2);
        for (let i = 0; i < 90 && ground.getAnimations().length; i++) {
          await new Promise((done) => requestAnimationFrame(done));
          const end = byId("inner").getBoundingClientRect().bottom;
          if (byId("inner").offsetHeight) expect(Math.abs(ground.getBoundingClientRect().bottom - 6 - end), name).toBeLessThan(1.5);
        }
        expect(ground.getBoundingClientRect().height).toBeCloseTo(height, 0);
      }
    });

    it("stays while a mouse goes to it across the next row, and while it rests on the way", async () => {
      root.removeAttribute("data-open");
      // The page is wide, so that its last pages stand below the row under this one.
      nest(true);
      start();
      hover(byId("teams"));
      await pause(300);
      const [x, y] = middle(byId("teams"));
      const page = middle(byId("sky"));
      await glide([x, y], page, 420);
      expect(flyout()).toBe("Teams");
      const row = byId("teams").getBoundingClientRect();
      await glide([row.right + 5, y], [row.right + 6, y], 32);
      await pause(400);
      expect(flyout()).toBe("Teams");
    });

    it("goes on to the next row for a mouse that goes down, or stops there", async () => {
      root.removeAttribute("data-open");
      nest(true);
      start();
      hover(byId("teams"));
      await pause(300);
      await glide(middle(byId("teams")), middle(byId("orders")), 100);
      await pause(130);
      expect(flyout()).toBe("Page orders");
      hover(byId("teams"));
      await pause(300);
      const [x, y] = middle(byId("orders"));
      await glide(middle(byId("teams")), [x + 12, y], 160);
      await pause(320);
      expect(flyout()).toBe("Page orders");
    });
  });

  it("opens pages beside the icons by keys and goes back with Escape", async () => {
    root.removeAttribute("data-open");
    start();
    const press = (key: string): boolean => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    byId("teams").focus();
    byId("teams").click();
    expect(flyout()).toBe("Teams");
    press("ArrowRight");
    expect(document.activeElement).toBe(byId("red"));
    press("Escape");
    expect(document.activeElement).toBe(byId("teams"));
    await pause(320);
    expect(flyout()).toBeNull();
  });

  it("lies over the page on a phone: keys stay in it, the shade and Escape shut it", async () => {
    start(390);
    byId("menu-button").focus();
    shell.toggle("menu");
    expect(calls).toEqual(["menu true true"]);
    expect(root.hasAttribute("data-open")).toBe(true);
    expect(part("page").inert).toBe(true);
    await rested();
    expect(left(part("menu"))).toBe(0);
    byId("orders").focus();
    byId("orders").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(root.hasAttribute("data-phone-open")).toBe(false);
    expect(part("page").inert).toBe(false);
    expect(document.activeElement).toBe(byId("menu-button"));
    await rested();
    expect(getComputedStyle(part("menu")).visibility).toBe("hidden");
    shell.setOpen("menu", true);
    shell.setOpen("aside", true);
    expect(shell.isOpen("menu")).toBe(false);
    root.querySelector<HTMLElement>('[data-shell-fade="dim"]')!.click();
    expect(shell.isOpen("aside")).toBe(false);
  });

  describe("a finger that has the menu of a phone", () => {
    /** Sends one event of a finger, counted from the left of the shell. */
    function finger(type: string, x: number, target: EventTarget = window): void {
      const { left: from, top } = root.getBoundingClientRect();
      const place = { clientX: from + x, clientY: top + 200, pointerId: 4, pointerType: "touch" };
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, buttons: 1, ...place }));
    }

    beforeEach(() => root.removeAttribute("data-open"));

    it("keeps it when it was quicker than the first word about the size", async () => {
      start(390);
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      expect(root.hasAttribute("data-phone-open")).toBe(true);
      expect(left(part("menu"))).toBeCloseTo(-240, 0);
      await pause(50);
      expect(left(part("menu"))).toBeCloseTo(-240, 0);
      finger("pointermove", 140);
      expect(left(part("menu"))).toBeCloseTo(-120, 0);
      finger("pointerup", 200);
      await rested();
      expect(left(part("menu"))).toBe(0);
    });

    it("keeps it while the window gets shorter, as when the bar of a browser comes back", async () => {
      start(390);
      await pause(50);
      finger("pointerdown", 10, part("page"));
      finger("pointermove", 20);
      finger("pointermove", 140);
      root.style.height = "440px";
      await pause(50);
      expect(left(part("menu"))).toBeCloseTo(-120, 0);
      finger("pointerup", 200);
      await rested();
      expect(left(part("menu"))).toBe(0);
      root.style.height = "500px";
      await pause(50);
      expect(left(part("menu"))).toBe(0);
    });
  });

  it("tells how far below the window it begins, for a panel as tall as the window", async () => {
    host.style.marginTop = "0px";
    start(390);
    const top = root.getBoundingClientRect().top;
    host.style.marginTop = "120px";
    shell.setOpen("menu", true);
    expect(root.style.getPropertyValue("--shell-away")).toBe(`${top + 120}px`);
    shell.setOpen("menu", false);
    root.setAttribute("data-scroll", "contained");
    shell.setOpen("menu", true);
    expect(root.style.getPropertyValue("--shell-away")).toBe("0px");
    await rested();
  });

  it("tells the distance of a panel that was open before the script came", () => {
    host.style.marginTop = "0px";
    start(390);
    shell.destroy();
    root.style.removeProperty("--shell-away");
    root.setAttribute("data-phone-open", "");
    host.style.marginTop = "40px";
    const top = root.getBoundingClientRect().top;
    shell = attachAppShell(root, {});
    expect(root.style.getPropertyValue("--shell-away")).toBe(`${top}px`);
  });

  it("follows its width: what was beside the page lies over it and is shut", async () => {
    start();
    expect(shell.isOver("menu")).toBe(false);
    host.style.width = "500px";
    await pause(60);
    expect(shell.isOver("menu")).toBe(true);
    expect(shell.isOpen("menu")).toBe(false);
    expect(left(part("page"))).toBe(0);
    host.style.width = "1100px";
    await pause(60);
    expect(shell.isOpen("menu")).toBe(true);
    expect(left(part("page"))).toBe(240);
    expect(root.getAnimations({ subtree: true })).toEqual([]);
  });

  it("moves its links to the top, with the last ones in More when there is no room", async () => {
    start();
    await pause(50);
    root.setAttribute("data-links", "top");
    await rested();
    expect(left(part("page"))).toBe(0);
    expect(byId("orders").getBoundingClientRect().top).toBe(byId("home").getBoundingClientRect().top);
    expect(root.querySelectorAll("[data-tucked]")).toHaveLength(0);
    host.style.width = "790px";
    part("menu").style.right = "480px";
    await pause(80);
    expect(root.querySelectorAll("[data-tucked]").length).toBeGreaterThan(0);
  });

  it("glances at a hidden menu", async () => {
    root.removeAttribute("data-open");
    root.setAttribute("data-collapsible", "offcanvas");
    start();
    expect(getComputedStyle(part("menu")).visibility).toBe("hidden");
    part("rim").dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    expect(getComputedStyle(part("menu")).visibility).toBe("visible");
    shell.setOpen("menu", true);
    expect(root.hasAttribute("data-glance")).toBe(false);
  });

  it("does nothing once it is destroyed", async () => {
    const onOpenChange = vi.fn();
    start(1100, { onOpenChange });
    shell.destroy();
    root.removeAttribute("data-open");
    await pause(40);
    expect(left(part("page"))).toBe(56);
    hover(byId("orders"));
    await pause(120);
    expect(flyout()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("leaves the page in use under the panel of a tablet, and takes it on a phone", async () => {
    start(900);
    await pause(50);
    shell.setOpen("aside", true);
    await rested();
    expect(part("page").inert).toBe(false);
    host.style.width = "390px";
    await vi.waitFor(() => expect(part("page").inert).toBe(true));
    host.style.width = "900px";
    await vi.waitFor(() => expect(part("page").inert).toBe(false));
    expect(shell.isOpen("aside")).toBe(true);
  });

  it("shuts the panel of a tablet by Escape, and gives the focus back to its button", async () => {
    start(900);
    await pause(50);
    shell.setOpen("aside", true);
    byId("in-aside").focus();
    byId("in-aside").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(shell.isOpen("aside")).toBe(false);
    expect(document.activeElement).toBe(root.querySelector('[data-shell-trigger="aside"]'));
  });

  it("names a row below the links too, by its words and not by the picture before them", async () => {
    root.removeAttribute("data-open");
    start();
    hover(byId("person"));
    await pause(120);
    expect(flyout()).toBe("Kim Hall");
  });

  it("answers the press and the key that came before it was there", async () => {
    const widths: number[] = [];
    start(1100, { onWidthChange: (_panel, width) => void widths.push(Math.round(width)) });
    await pause(50);
    const handle = part("edge");
    const at = handle.getBoundingClientRect();
    /** Sends one event of a mouse, counted from where the handle was. */
    const mouse = (type: string, dx: number, target: EventTarget = window): PointerEvent => {
      const event = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "mouse",
        buttons: 1,
        clientX: at.left + dx,
        clientY: at.top + 20,
      });
      if (type !== "pointerdown") target.dispatchEvent(event);
      return event;
    };
    const press = mouse("pointerdown", 0);
    Object.defineProperty(press, "target", { value: handle });
    shell.take(press);
    mouse("pointermove", 5);
    mouse("pointermove", 45);
    await pause(120);
    mouse("pointerup", 45);
    await rested();
    expect(widths.at(-1)).toBe(281);

    const key = new KeyboardEvent("keydown", { key: "Home", cancelable: true });
    Object.defineProperty(key, "target", { value: handle });
    shell.take(key);
    await rested();
    expect(widths.at(-1)).toBe(176);
  });

  it("changes at once when the app wants no motion", async () => {
    root.setAttribute("data-reduce-motion", "");
    start();
    await pause(50);
    shell.toggle("menu");
    expect(left(part("page"))).toBe(56);
    expect(root.getAnimations({ subtree: true })).toEqual([]);
  });

  it("fades words that no component marked, in an ordinary element of a row", async () => {
    byId("orders").innerHTML = "<span>Orders</span>";
    start();
    await pause(50);
    shell.toggle("menu");
    await new Promise((done) => setTimeout(done, 100));
    expect(byId("orders").querySelector("span")!.getAnimations().length).toBeGreaterThan(0);
    await rested();
  });

  describe("another page", () => {
    /** Opens the page of another row, the way an app does: the mark goes over, the content is another one. */
    function open(id: string, content = "<p>Other</p>"): void {
      root.querySelector("[aria-current]")?.removeAttribute("aria-current");
      byId(id).setAttribute("aria-current", "page");
      if (content) part("page").innerHTML = content;
    }
    /** Lists where the content of the page begins its way, one entry per element. */
    async function starts(): Promise<unknown[]> {
      await new Promise((done) => requestAnimationFrame(done));
      return [...part("page").children].flatMap((child) => child.getAnimations().map((way) => (way.effect as KeyframeEffect).getKeyframes()[0]!.translate));
    }

    it("comes from below for a row further down, from above for one further up", async () => {
      start();
      open("orders");
      expect(await starts()).toEqual(["0px 10px"]);
      await rested();
      open("home");
      expect(await starts()).toEqual(["0px -10px"]);
      await rested();
      expect(part("page").querySelector("p")!.getAttribute("style")).toBeNull();
    });

    it("stands still while only the mark goes, as in a list of headings", async () => {
      start();
      open("orders", "");
      expect(await starts()).toEqual([]);
    });

    it("comes too when only its words are others, or when they come after the row", async () => {
      part("page").innerHTML = "<h1>Home</h1>";
      start();
      open("orders", "");
      part("page").querySelector("h1")!.firstChild!.nodeValue = "Orders";
      expect(await starts()).toEqual(["0px 10px"]);
      await rested();
      open("home", "");
      expect(await starts()).toEqual([]);
      part("page").innerHTML = "<h1>Home</h1>";
      expect(await starts()).toEqual(["0px -10px"]);
    });

    it("comes on a phone as well, where the same tap shuts the menu", async () => {
      start(390);
      shell.toggle("menu");
      await rested();
      open("orders");
      shell.toggle("menu");
      expect(await starts()).toEqual(["0px 10px"]);
    });

    it("stands still when content changes and the row stays", async () => {
      start();
      part("page").innerHTML = "<p>More</p>";
      expect(await starts()).toEqual([]);
    });

    it("leaves tools that stay over the page where they are", async () => {
      start();
      open("orders", '<div style="position:sticky;top:0">Tools</div><p>Other</p>');
      expect(await starts()).toEqual(["0px 10px"]);
    });

    it("is left alone when the app moves its pages itself, or wants no motion", async () => {
      start();
      part("page").dataset.shellPage = "still";
      open("orders");
      expect(await starts()).toEqual([]);
      part("page").dataset.shellPage = "";
      root.setAttribute("data-reduce-motion", "");
      open("home");
      expect(await starts()).toEqual([]);
    });
  });
});
