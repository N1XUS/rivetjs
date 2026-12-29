import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachAppShell, type AppShellController } from "../app-shell/index.ts";

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const frame = (): Promise<number> => new Promise((done) => requestAnimationFrame(done));

/** A shell with everything that comes and goes between the menu and the bar, the way `@rivetjs/ui` lays it out. */
const STYLES = `
  .d-host { container-type: inline-size; width: 1100px } .d-host * { box-sizing: border-box; margin: 0 }
  .d-root { --shell-menu-width: 240px; --w: 0px; position: relative; height: 400px; overflow: hidden }
  .d-root[data-open]:not([data-links="top"]) { --w: 240px }
  .d-root header { position: absolute; inset: 0 0 auto; height: 56px; display: flex } .d-root header b { width: 240px }
  .d-root[data-links="top"] header b { width: 100px } .d-root [data-shell-room] { flex: 1 }
  .d-root main { position: absolute; inset: 56px 0 0 var(--w); overflow: auto; scrollbar-width: none } .d-root main p { height: 1500px }
  .d-root [data-shell-menu] { position: absolute; inset: 56px auto 0 0; width: 240px }
  .d-root[data-collapsible="icon"]:not([data-open], [data-links="top"]) [data-shell-menu] { width: 56px }
  .d-root[data-links="top"] [data-shell-menu] { inset: 0 60px auto 100px; width: auto; height: 56px }
  .d-root ul { list-style: none; padding: 0 } .d-root[data-links="top"] ul { display: flex }
  .d-root li { position: relative } .d-root a { display: flex; height: 36px; padding: 0 12px } .d-root svg { width: 16px; height: 16px }
  .d-root svg + span { margin-left: 12px } .d-root em { position: absolute; right: 8px; top: 8px }
  .d-root[data-links="top"] li { display: flex } .d-root[data-links="top"] em { position: static }
  .d-root[data-links="top"] svg { position: absolute; opacity: 0 } .d-root[data-links="top"] svg + span { margin-left: 0 }
  .d-root[data-links="top"] footer, .d-root[data-links="top"] [data-shell-trigger="menu"] { display: none }
  .d-root [data-shell-trigger="menu"] { width: 40px; padding: 0 } .d-root:not([data-links="top"]) nav { overflow: clip auto; height: 300px; mask: linear-gradient(#000, #000) }
  .d-root aside { position: absolute; inset: 56px 0 0 auto; width: 290px } .d-root:not([data-aside], [data-phone-aside]) aside:not([data-moving]) { visibility: hidden }
  .d-root [data-shell-scrollbar] { position: absolute; width: 10px; left: 0; top: 0; height: 0; z-index: 5; visibility: hidden }
  .d-root [data-shell-scrollbar][data-on] { visibility: visible } .d-root [data-shell-scrollbar] i { display: block }
  @container (max-width: 767.98px) {
    .d-root { --w: 0px !important } .d-root [data-shell-menu] { left: -240px } .d-root[data-variant="inset"] [data-shell-menu] { left: -28px }
    .d-root:not([data-phone-open]) [data-shell-menu]:not([data-moving]) { visibility: hidden } .d-root[data-phone-open] [data-shell-menu] { left: 0 }
  }`;

const link = (id: string): string =>
  `<li data-shell-item data-shell-follow="x y" id="${id}"><a data-shell-row href="#${id}"><svg></svg><span data-shell-fade="words">Page ${id}</span></a><em data-shell-follow="y">3</em></li>`;
const MARKUP = `<div class="d-root" data-variant="plain" data-collapsible="offcanvas" data-open>
  <header data-shell-strip><button data-shell-trigger="menu">Menu</button><b>Name</b><i data-shell-room></i><button data-shell-trigger="aside">Details</button></header>
  <main data-shell-page data-shell-follow="x"><p>Text</p></main>
  <div data-shell-fade="dim"></div>
  <div data-shell-menu data-shell-follow="x"><div data-shell-menu-inner data-shell-follow="x y">
    <nav data-shell-nav style="position:relative"><ul>${["one", "two", "three", "four", "five", "six"].map(link).join("")}</ul></nav>
    <footer>Kim Hall</footer></div></div>
  <aside data-shell-aside data-shell-follow="x"><div data-shell-aside-inner><h2>Lind</h2><p id="note">40 rolls</p></div></aside>
  <i data-shell-scrollbar><i></i></i></div>`;

describe("app-shell details", () => {
  let host: HTMLElement;
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let shell: AppShellController;
  const find = (selector: string): HTMLElement => root.querySelector(selector)!;
  const left = (selector: string): number => find(selector).getBoundingClientRect().left - root.getBoundingClientRect().left;
  /** Attaches the shell to a host of a width. */
  async function start(width = 1100): Promise<void> {
    host.style.width = `${width}px`;
    shell = attachAppShell(root, {});
    await pause(60);
  }
  /** Waits until nothing moves any more. */
  async function rested(): Promise<void> {
    await frame();
    for (let i = 0; i < 200 && root.getAnimations({ subtree: true }).length; i++) await frame();
    await frame();
  }

  beforeEach(() => {
    style = document.createElement("style");
    style.textContent = STYLES;
    host = document.createElement("div");
    host.className = "d-host";
    host.innerHTML = MARKUP;
    document.body.append(style, host);
    root = host.firstElementChild as HTMLElement;
  });
  afterEach(() => {
    shell.destroy();
    host.remove();
    style.remove();
  });

  describe("links that move into the bar", () => {
    /** Holds all animations of the shell at a moment of the way. */
    function holdAt(ms: number): void {
      for (const animation of root.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = ms;
      }
    }
    /** Moves the links and stops right after that. */
    async function move(to: "top" | "side"): Promise<void> {
      root.setAttribute("data-links", to);
      await Promise.resolve();
    }

    it("begins where everything stood: words, counts and icons, both ways", async () => {
      await start();
      const places = (): number[] => ["#two span", "#two em", "#six span"].map(left);
      for (const to of ["top", "side"] as const) {
        const before = places();
        await move(to);
        holdAt(0);
        places().forEach((place, i) => expect(Math.abs(place - before[i]!)).toBeLessThan(2));
        expect(Number(getComputedStyle(find("#two svg")).opacity)).toBe(to === "top" ? 1 : 0);
        root.getAnimations({ subtree: true }).forEach((animation) => animation.play());
        await rested();
      }
    });

    it("sends them one after another over a pale page, and leaves nothing behind", async () => {
      await start();
      const from = ["#one", "#six"].map((id) => find(id).getBoundingClientRect().top);
      await move("top");
      holdAt(70);
      const gone = ["#one", "#six"].map((id, i) => {
        const top = find(id).getBoundingClientRect().top;
        return (from[i]! - top) / (from[i]! - root.getBoundingClientRect().top);
      });
      expect(gone[0]).toBeGreaterThan(gone[1]! + 0.1);
      expect(Number(getComputedStyle(find("main")).opacity)).toBeLessThan(0.7);
      root.getAnimations({ subtree: true }).forEach((animation) => animation.play());
      await rested();
      expect(find("main").style.opacity).toBe("");
      expect(find("#two span").style.transform).toBe("");
      expect(root.querySelector("[data-shell-ghost]")).toBeNull();
    });

    it("lets the foot of the menu fade where it stood, and come back", async () => {
      await start();
      const { top } = find("footer").getBoundingClientRect();
      await move("top");
      const ghost = find("[data-shell-ghost]");
      expect(ghost.textContent).toBe("Kim Hall");
      expect(ghost.getBoundingClientRect().top).toBeCloseTo(top, 0);
      await rested();
      await move("side");
      holdAt(0);
      expect(Number(getComputedStyle(find("footer")).opacity)).toBe(0);
    });

    it("takes every icon along with its words, and shows the button of the menu last", async () => {
      await start();
      const gap = (): number => left("#two span") - left("#two svg");
      const distance = gap();
      const clear = (): number => Number(getComputedStyle(find('[data-shell-trigger="menu"]')).opacity);
      for (const to of ["top", "side"] as const) {
        await move(to);
        for (const ms of [0, 40, 80, 120]) {
          holdAt(ms);
          expect(Math.abs(gap() - distance), `${to} ${ms}`).toBeLessThan(1);
        }
        if (to === "side") holdAt(40);
        if (to === "side") expect(clear()).toBe(0);
        root.getAnimations({ subtree: true }).forEach((animation) => animation.play());
        await rested();
      }
      expect(clear()).toBe(1);
    });

    it("cuts no link off on its way into the menu, whose list scrolls at rest", async () => {
      find("nav").style.height = "120px";
      await start();
      await move("top");
      await rested();
      await move("side");
      expect(getComputedStyle(find("nav")).overflowY).toBe("visible");
      expect(getComputedStyle(find("nav")).maskImage).toBe("none");
      expect(getComputedStyle(find("nav")).clipPath).toMatch(/^inset\(-\d+px -\d+px 0px\)$/);
      await rested();
      expect(getComputedStyle(find("nav")).overflowY).toBe("auto");
      expect(find("nav").getAttribute("style")).toBe("position: relative; height: 120px;");
    });

    it("never moves the free room of the bar, because the links are placed by it", async () => {
      await start();
      await move("top");
      expect(find("[data-shell-room]").style.transform).toBe("");
    });
  });

  describe("scrollbar", () => {
    const bar = (): HTMLElement => find("[data-shell-scrollbar]");
    /** Moves a pointer over an element. */
    const over = (selector: string, pointerType: string): boolean =>
      find(selector).dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType }));

    it("lies at the end of what a mouse moves over, and says how far it is scrolled", async () => {
      await start();
      over("main p", "mouse");
      expect(bar().hasAttribute("data-on")).toBe(true);
      expect(bar().getBoundingClientRect().right).toBeCloseTo(find("main").getBoundingClientRect().right - 1, 0);
      const thumb = bar().firstElementChild!;
      const before = thumb.getBoundingClientRect().top;
      find("main").scrollTop = 1e6;
      await pause(50);
      expect(thumb.getBoundingClientRect().top).toBeGreaterThan(before + 100);
      expect(thumb.getBoundingClientRect().bottom).toBeCloseTo(bar().getBoundingClientRect().bottom, 0);
    });

    it("stays while something in the menu moves and no panel does", async () => {
      await start();
      over("main p", "mouse");
      find("#one").setAttribute("data-open", "");
      await Promise.resolve();
      expect(bar().hasAttribute("data-on")).toBe(true);
      find("main").scrollTop = 40;
      await rested();
      expect(bar().hasAttribute("data-on")).toBe(true);
    });

    it("stays away for a finger and where nothing scrolls, and leaves before the layout changes", async () => {
      await start();
      over("main p", "touch");
      over("nav", "mouse");
      expect(bar().hasAttribute("data-on")).toBe(false);
      over("main p", "mouse");
      shell.setOpen("menu", false);
      expect(bar().hasAttribute("data-on")).toBe(false);
    });
  });

  describe("content of the side panel", () => {
    const moving = (): number => find("[data-shell-aside-inner]").getAnimations({ subtree: true }).length;

    it("arrives when the heading is another one, not when a number in it counts", async () => {
      root.setAttribute("data-aside", "");
      await start();
      find("#note").textContent = "41 rolls";
      await frame();
      expect(moving()).toBe(0);
      find("h2").textContent = "Astoria";
      await frame();
      expect(moving()).toBe(2);
      find("h2").textContent = "Astoria 7";
      await pause(400);
      expect(moving()).toBe(0);
    });

    it("stands still where the app wants that, and while the panel is shut", async () => {
      await start();
      find("h2").textContent = "Astoria";
      await frame();
      expect(moving()).toBe(0);
      shell.destroy();
      root.setAttribute("data-aside", "");
      find("aside").setAttribute("data-shell-aside", "still");
      await start();
      find("h2").textContent = "Marin";
      await frame();
      expect(moving()).toBe(0);
    });
  });

  describe("what stands at the end of a row", () => {
    /** Width of the menu in pixels when only its icons are left. */
    const NARROW = 56;
    /** Gives a menu that shuts to its icons a row with a name and a chip right behind it. */
    async function startWith(name: string): Promise<void> {
      root.setAttribute("data-collapsible", "icon");
      root.style.setProperty("--shell-menu-closed", `${NARROW}px`);
      find("#two span").textContent = name;
      find("#two a").insertAdjacentHTML("beforeend", '<b id="chip" data-shell-fade="ends">New</b>');
      Object.assign(find("#two span").style, { whiteSpace: "nowrap", overflow: "hidden", flexShrink: "0" });
      // Like the real one, it belongs to the end of its row: a narrow row takes it far to the left.
      const [words, chip] = [find("#two span"), find("#chip")];
      Object.assign(find("#two a").style, { position: "relative" });
      Object.assign(chip.style, { position: "absolute", top: "0", right: "0" });
      const [row, letters] = [find("#two a"), words].map((part) => part.getBoundingClientRect().right);
      chip.style.right = `${row! - letters! - 12 - chip.offsetWidth}px`;
      await start();
    }
    /** Tells how far a chip that can be seen lies on its name in the worst moment of the way, and how clear it is at the end. */
    async function watchWay(): Promise<{ start: number; overlap: number; seen: number }> {
      let [overlap, seen] = [0, 0];
      const text = document.createRange();
      const animations = root.getAnimations({ subtree: true });
      animations.forEach((animation) => animation.pause());
      let start = 0;
      for (let ms = 0; ms < 700; ms += 10) {
        for (const animation of animations) animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
        if (ms === 0) start = left("#chip");
        text.selectNodeContents(find("#two span"));
        seen = Number(getComputedStyle(find("#chip")).opacity);
        const [letters, box] = [text, find("#two span")].map((part) => part.getBoundingClientRect().right);
        const over = Math.min(letters!, box!) - find("#chip").getBoundingClientRect().left;
        if (seen > 0.02) overlap = Math.max(overlap, over);
      }
      animations.forEach((animation) => animation.play());
      await rested();
      return { start, overlap, seen };
    }

    /** Adds a small button behind the chip that shows itself only to a pointer, and tells how clear it is on the way. */
    async function shutWithButton(): Promise<{ clear: number[]; overlap: number }> {
      await startWith("Research assistant for bread");
      shell.destroy();
      find("#two").insertAdjacentHTML("beforeend", '<button id="more" data-shell-fade="hover">x</button>');
      const { left: from, right: to } = find("#chip").getBoundingClientRect();
      const row = find("#two").getBoundingClientRect().right;
      Object.assign(find("#more").style, { position: "absolute", top: "0", width: "12px", padding: "0" });
      find("#more").style.right = `${row - to - 14}px`;
      expect(from).toBeLessThan(to);
      await start();
      shell.setOpen("menu", false);
      const animations = root.getAnimations({ subtree: true });
      animations.forEach((animation) => animation.pause());
      const clear: number[] = [];
      let overlap = -Infinity;
      for (let ms = 0; ms < 200; ms += 10) {
        for (const animation of animations) animation.currentTime = ms;
        clear.push(Number(getComputedStyle(find("#more")).opacity));
        const over = find("#chip").getBoundingClientRect().right - find("#more").getBoundingClientRect().left;
        if (clear.at(-1)! > 0.02) overlap = Math.max(overlap, over);
      }
      animations.forEach((animation) => animation.play());
      return { clear, overlap };
    }

    /** Runs something as on a device with a pointer that can rest on things, or on one with fingers only. */
    async function onDevice<Result>(hasPointer: boolean, run: () => Promise<Result>): Promise<Result> {
      const real = window.matchMedia.bind(window);
      const ask = vi.spyOn(window, "matchMedia").mockImplementation((query) => {
        const answer = { "(hover: none)": !hasPointer, "(hover: hover)": hasPointer }[query];
        return answer === undefined ? real(query) : ({ matches: answer } as MediaQueryList);
      });
      try {
        return await run();
      } finally {
        ask.mockRestore();
      }
    }

    it("leaves a button alone that waits for the pointer", async () => {
      const { clear } = await onDevice(true, shutWithButton);
      expect(new Set(clear)).toEqual(new Set([1]));
    });

    it("takes that button along where no pointer can uncover it, never over the chip before it", async () => {
      const { clear, overlap } = await onDevice(false, shutWithButton);
      expect(clear[0]).toBe(1);
      expect(clear.at(-1)).toBe(0);
      expect(overlap).toBeLessThan(0.5);
    });

    it("never lies on a long name, neither when the menu shuts nor when it opens", async () => {
      await startWith("Research assistant for bread");
      expect(left("#chip") - (left("#two span") + find("#two span").offsetWidth)).toBeCloseTo(12, 0);
      const place = left("#chip");
      shell.setOpen("menu", false);
      const shut = await watchWay();
      expect(Math.abs(shut.start - place)).toBeLessThan(1);
      expect(shut.overlap).toBeLessThan(1);
      shell.setOpen("menu", true);
      const { overlap, seen } = await watchWay();
      expect(overlap).toBeLessThan(1);
      expect(seen).toBeGreaterThan(0.95);
    });
  });

  for (const around of ["page", "shell"] as const)
    it(`stands on its new side at once when the words of the ${around} run the other way`, async () => {
      await start();
      const holder = around === "page" ? document.documentElement : root;
      find("header").style.paddingInlineStart = "20px";
      holder.dir = "rtl";
      try {
        await frame();
        expect(root.getAnimations({ subtree: true }).length).toBe(0);
        const { left: before } = find("#two span").getBoundingClientRect();
        root.setAttribute("data-links", "top");
        await Promise.resolve();
        for (const animation of root.getAnimations({ subtree: true })) {
          animation.pause();
          animation.currentTime = 0;
        }
        expect(Math.abs(find("#two span").getBoundingClientRect().left - before)).toBeLessThan(2);
      } finally {
        document.documentElement.removeAttribute("dir");
      }
    });

  it("never shows a shut menu while the shell gets another look, which keeps it elsewhere", async () => {
    root.removeAttribute("data-open");
    await start(390);
    root.setAttribute("data-variant", "inset");
    await Promise.resolve();
    expect(getComputedStyle(find("[data-shell-menu]")).visibility).toBe("hidden");
    await rested();
    shell.setOpen("menu", true);
    expect(getComputedStyle(find("[data-shell-menu]")).visibility).toBe("visible");
    await rested();
    shell.setOpen("menu", false);
    expect(getComputedStyle(find("[data-shell-menu]")).visibility).toBe("visible");
  });

  it("uncovers a menu that lies under the page of a phone", async () => {
    root.setAttribute("data-variant", "inset");
    root.removeAttribute("data-open");
    await start(390);
    shell.setOpen("menu", true);
    expect(Number(find("[data-shell-menu]").style.opacity || 1)).toBeLessThan(0.2);
    await rested();
    expect(find("[data-shell-menu]").style.opacity).toBe("");
  });
});
