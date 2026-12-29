import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { attachAppShell, type AppShellController } from "../app-shell/index.ts";

/** A shell in a page that scrolls: bar and menu stay in sight, `cards` puts 8px around everything, a shut menu shows only icons. */
const STYLES = `
  .l-host { container-type: inline-size; width: 1100px } .l-host * { box-sizing: border-box; margin: 0 }
  .l-root { --gap: 0px; --w: 240px; --shell-menu-width: 240px; --shell-menu-closed: 56px; position: relative; display: grid; background: rgb(255, 255, 255) }
  .l-root[data-variant="cards"] { --gap: 8px; background: rgb(200, 200, 200) } .l-root:not([data-open]) { --w: 56px }
  .l-root[data-changing-look] { transition: background-color 280ms }
  .l-root > * { grid-area: 1 / 1 }
  .l-root [data-shell-strip] { position: sticky; top: var(--gap); align-self: start; height: 56px; z-index: 2 }
  .l-root [data-shell-menu] { position: sticky; top: 0; align-self: start; width: var(--w); height: 500px; padding-top: calc(56px + var(--gap)) }
  .l-root [data-shell-menu-inner] { position: relative; margin-left: var(--gap) }
  .l-root [data-shell-page] { margin: calc(56px + var(--gap)) 0 0 var(--w); height: 3000px }
  .l-root [data-shell-box] { position: absolute; inset: 0 } .l-root [data-shell-box] > i { position: absolute; inset: 0 }
  .l-root ul { list-style: none; padding: 0 } .l-root [data-shell-row] { position: relative; display: flex; height: 36px }
  .l-root [data-shell-fade="ends"] { position: absolute; right: 8px; width: 16px; height: 16px }
  .l-root [data-shell-window] { position: relative } .l-root [data-shell-window] > div { height: 60px; border-radius: 12px }
  .l-root:not([data-open]) [data-moving] [data-shell-window] { width: 240px; translate: -184px; overflow: clip }
  .l-root:not([data-open]) [data-moving] [data-shell-window] > div { translate: 184px }
  .l-root[data-open] [data-moving] [data-shell-window] { overflow: clip }
  .l-root:not([data-open]) [data-shell-menu]:not([data-moving]) [data-shell-window] { visibility: hidden; height: 0; overflow: clip }`;

const MARKUP = `<div class="l-root" data-variant="plain" data-collapsible="icon" data-open>
  <main data-shell-page data-shell-follow="x y"></main>
  <div data-shell-menu data-shell-follow="x"><i data-shell-box="ground"><i data-shell-follow="x width"></i></i><div data-shell-menu-inner data-shell-follow="x y"><nav data-shell-nav style="position:relative"><ul>
    <li data-shell-item data-shell-follow="x y"><a data-shell-row id="home" href="#home"><b data-shell-fade="words">Home</b><i data-shell-fade="ends" id="end"></i></a></li>
    <li data-shell-item data-shell-follow="x y"><a data-shell-row href="#more"><b data-shell-fade="words">More</b></a></li></ul></nav>
    <div data-shell-window data-shell-fade="words"><div id="box">41 of 50 GB used</div></div></div></div>
  <header data-shell-strip data-shell-follow="y"><button data-shell-trigger="menu">Menu</button></header></div>`;

describe("app-shell, looks and places in sight", () => {
  let host: HTMLElement;
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let shell: AppShellController;
  const find = (selector: string): HTMLElement => root.querySelector(selector)!;
  const boxOf = (selector: string): DOMRect => find(selector).getBoundingClientRect();
  const frame = (): Promise<number> => new Promise((done) => requestAnimationFrame(done));

  /** Waits until the script has let go of everything. */
  async function rested(): Promise<void> {
    await frame();
    for (let i = 0; i < 200 && root.getAnimations({ subtree: true }).length; i++) await frame();
    await frame();
  }

  beforeEach(() => {
    style = document.createElement("style");
    style.textContent = STYLES;
    host = document.createElement("div");
    host.className = "l-host";
    host.innerHTML = MARKUP;
    document.body.append(style, host);
    root = host.firstElementChild as HTMLElement;
    shell = attachAppShell(root);
  });
  afterEach(() => {
    shell.destroy();
    scrollTo(0, 0);
    host.remove();
    style.remove();
  });

  it("keeps the rows in their places when the page has been scrolled since the last change", async () => {
    await frame();
    const top = boxOf("#home").top;
    scrollTo(0, 900);
    await frame();
    expect(boxOf("#home").top).toBeCloseTo(top, 0);
    for (let turn = 0; turn < 2; turn++) {
      shell.toggle("menu");
      for (let i = 0; i < 6; i++) {
        await frame();
        expect(boxOf("#home").top).toBeCloseTo(top, 0);
      }
      await rested();
    }
  });

  it("leads bar, page and rows to another look instead of putting them there", async () => {
    await frame();
    const parts = ["[data-shell-strip]", "[data-shell-page]", "#home"];
    const before = parts.map((part) => boxOf(part).top);
    const end = boxOf("#end").right;
    root.setAttribute("data-variant", "cards");
    await frame();
    expect(root.hasAttribute("data-changing-look")).toBe(true);
    parts.forEach((part, i) => expect(boxOf(part).top - before[i]!).toBeLessThan(3));
    expect(boxOf("#home").left - root.getBoundingClientRect().left).toBeLessThan(3);
    const colours = new Set<string>();
    for (let i = 0; i < 10; i++) {
      await frame();
      colours.add(getComputedStyle(root).backgroundColor);
      expect(boxOf("#end").right).toBeCloseTo(end, 0);
    }
    expect(colours.size).toBeGreaterThan(3);
    await rested();
    await new Promise((done) => setTimeout(done, 400));
    parts.forEach((part, i) => expect(boxOf(part).top - before[i]!).toBeCloseTo(8, 0));
    expect(boxOf("#home").left - root.getBoundingClientRect().left).toBeCloseTo(8, 0);
    expect(root.hasAttribute("data-changing-look")).toBe(false);
  });

  it("does not take the colours along when only the menu shuts", async () => {
    await frame();
    root.removeAttribute("data-open");
    await frame();
    expect(root.hasAttribute("data-changing-look")).toBe(false);
  });

  it("lets a group without room in a narrow menu end where the menu does, with its content standing still", async () => {
    await frame();
    const left = boxOf("#box").left;
    for (const isOpening of [false, true]) {
      shell.toggle("menu");
      let last = isOpening ? 0 : 1000;
      for (let i = 0; i < 12; i++) {
        await frame();
        const window = boxOf("[data-shell-window]");
        const page = boxOf("[data-shell-page]").left;
        if (!find("[data-shell-menu]").hasAttribute("data-moving")) break;
        expect(window.right).toBeCloseTo(page, 0);
        expect(boxOf("#box").left).toBeCloseTo(left, 0);
        expect(find("[data-shell-window]").style.borderRadius).toBe("12px");
        if (isOpening) expect(window.right).toBeGreaterThanOrEqual(last - 0.5);
        else expect(window.right).toBeLessThanOrEqual(last + 0.5);
        last = window.right;
      }
      expect(last).not.toBe(isOpening ? 0 : 1000);
      await rested();
      expect(find("[data-shell-window]").style.borderRadius).toBe("");
    }
  });

  it("keeps such a group where it stands while the menu shuts, and takes the rows below it to their new places", async () => {
    const inner = find("[data-shell-menu-inner]");
    const group = find("[data-shell-window]");
    const foot = document.createElement("div");
    foot.setAttribute("data-shell-follow", "y");
    foot.style.cssText = "position: absolute; bottom: 0; left: 0; right: 0";
    inner.style.height = "400px";
    const row = document.createElement("a");
    row.setAttribute("data-shell-follow", "y");
    row.style.cssText = "display: block; height: 20px";
    inner.append(row, foot);
    const last = group.cloneNode(true) as HTMLElement;
    last.firstElementChild!.id = "last";
    foot.append(last);
    await rested();
    await frame();
    const groupTop = boxOf("#box").top;
    const lastTop = boxOf("#last").top;
    const rowTop = row.getBoundingClientRect().top;
    const seen: string[] = [];
    for (const step of ["shut", "open", "shut", "turn", "turn"]) {
      shell.toggle("menu");
      let before = row.getBoundingClientRect().top;
      for (let i = 0; i < (step === "turn" ? 8 : 90); i++) {
        await frame();
        if (!find("[data-shell-menu]").hasAttribute("data-moving")) break;
        const now = row.getBoundingClientRect().top;
        if (Math.abs(boxOf("#box").top - groupTop) > 1) seen.push(`${step} ${i} group ${boxOf("#box").top - groupTop}`);
        if (Math.abs(boxOf("#last").top - lastTop) > 1) seen.push(`${step} ${i} last ${boxOf("#last").top - lastTop}`);
        if (Math.abs(now - before) > 16) seen.push(`${step} ${i} row jumps ${now - before}`);
        before = now;
      }
      if (step === "turn") continue;
      await rested();
      const end = row.getBoundingClientRect().top;
      if (Math.abs(end - before) > 2) seen.push(`${step} row jumps at the end ${end - before}`);
      if (Math.abs(end - rowTop - (step === "open" ? 0 : -60)) > 1) seen.push(`${step} row ends at ${end - rowTop}`);
    }
    expect(seen.slice(0, 12).join("\n")).toBe("");
  });
});
