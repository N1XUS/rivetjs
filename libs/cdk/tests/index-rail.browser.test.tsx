// `@rivetjs/cdk/index-rail` in Chromium: a press jumps at once, the lens around the thumb, which letters stay letters, sections that
// change their height, the page as target, right-to-left, keys and focus.
import { afterEach, describe, expect, it } from "vitest";
import { around, lens } from "../index-rail/attach.ts";
import { attachIndexRail, watchSections, type IndexRailOptions } from "../index-rail/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWX"];
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  detach = undefined;
  host?.remove();
  document.scrollingElement!.scrollTop = 0;
});

function mount(options: IndexRailOptions = {}, { dir = "ltr", isPage = false, sectionStyle = "height:100px" } = {}) {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<div id="list" style="${isPage ? "" : "position:relative;height:500px;width:300px;overflow-y:auto"}">${LETTERS.map(
    (letter) => `<section data-index-section="${letter}" style="${sectionStyle}">${letter}</section>`,
  ).join(
    "",
  )}</div><div id="rail" data-index-rail style="position:fixed;top:10px;left:300px;width:44px;height:480px;display:flex;flex-direction:column">${LETTERS.map(
    (letter, i) =>
      `<button data-index-letter="${letter}" tabindex="${i ? -1 : 0}" style="flex:1;min-height:0;padding:0;border:0"><i data-index-dot></i><b data-index-label>${letter}</b></button>`,
  ).join("")}</div>`;
  document.body.append(host);
  const rail = host.querySelector<HTMLElement>("#rail")!;
  const list = host.querySelector<HTMLElement>("#list")!;
  const log: string[] = [];
  const self = attachIndexRail(rail, { target: isPage ? undefined : () => list, onSectionChange: (section) => log.push(section), ...options });
  rail.addEventListener("keydown", (event) => self.key(event));
  detach = () => self.destroy();
  return { rail, list, self, log, letter: (name: string) => rail.querySelector<HTMLElement>(`[data-index-letter="${name}"]`)! };
}
const send = (target: EventTarget, type: string, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 320, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );
const matrix = (element: Element) => new DOMMatrix(getComputedStyle(element).transform);

describe("lens", () => {
  it("keeps the ends and the thumb where they are and parts what is between", () => {
    expect(lens(0, 200, 480, 1)).toBeCloseTo(0);
    expect(lens(480, 200, 480, 1)).toBeCloseTo(480);
    expect(lens(200, 200, 480, 1)).toBe(200);
    expect(lens(220, 200, 480, 0)).toBeCloseTo(220);
    expect(lens(220, 200, 480, 1)).toBeGreaterThan(240);
    expect(lens(0, 0, 480, 1)).toBe(0);
  });
  it("keeps letters apart, and always the ends", () => {
    const places = [0, 5, 12, 30, 34, 60, 80, 90, 100];
    const on = [...around(places, 3)].sort((a, b) => a - b);
    expect(on).toContain(0);
    expect(on).toContain(3);
    expect(on).toContain(8);
    for (let i = 1; i < on.length; i++) expect(places[on[i]!]! - places[on[i - 1]!]!).toBeGreaterThanOrEqual(15);
  });
});

describe("thumb", () => {
  it("jumps on the press, follows, and closes", async () => {
    const { rail, list, log, letter } = mount();
    send(rail, "pointerdown", 10 + 105);
    expect(log).toEqual(["F"]);
    expect(list.scrollTop).toBe(500);
    expect(rail.hasAttribute("data-open")).toBe(true);
    await sleep(500);
    expect(matrix(letter("F")).a).toBeGreaterThan(1.8);
    expect(matrix(letter("F")).e).toBeLessThan(-24);
    expect(letter("F").dataset.shown).toBe("true");
    expect(rail.querySelectorAll("[data-shown='false']").length).toBeGreaterThan(0);
    send(window, "pointermove", 10 + 210);
    send(window, "pointermove", 10 + 212);
    expect(log).toEqual(["F", "K"]);
    expect(list.scrollTop).toBe(1000);
    expect(matrix(letter("K")).a).toBeGreaterThan(1.8);
    send(window, "pointermove", 2000);
    expect(log.at(-1)).toBe("X");
    send(window, "pointerup", 2000);
    await sleep(700);
    expect(rail.hasAttribute("data-open")).toBe(false);
    expect(rail.hasAttribute("data-active")).toBe(false);
    expect(rail.querySelectorAll("[data-shown]")).toHaveLength(0);
    expect(letter("K").style.transform).toBe("");
    expect(letter("X").tabIndex).toBe(0);
    expect(letter("A").tabIndex).toBe(-1);
  });

  it("ends at the section when others on the way turned out higher", async () => {
    const { rail, list, log } = mount({
      onSectionChange(section) {
        if (section === "M") for (const element of list.children) (element as HTMLElement).style.height = "140px";
      },
    });
    send(rail, "pointerdown", 10 + 245);
    await sleep(20);
    send(window, "pointerup", 10 + 245);
    expect(log).toEqual([]);
    expect(list.scrollTop).toBe(12 * 140);
  });

  it("takes the page along, respects scroll-padding, and mirrors in right-to-left", async () => {
    document.documentElement.style.scrollPaddingTop = "40px";
    const { rail, letter } = mount({}, { isPage: true, dir: "rtl" });
    const start = letter("A").ownerDocument.querySelector("[data-index-section='A']")!.getBoundingClientRect().top + scrollY;
    send(rail, "pointerdown", 10 + 105);
    expect(Math.round(scrollY)).toBe(Math.round(start + 500 - 40));
    await sleep(500);
    expect(matrix(letter("F")).e).toBeGreaterThan(24);
    send(window, "pointercancel", 10 + 105);
    document.documentElement.style.scrollPaddingTop = "";
  });

  it("does nothing while disabled", () => {
    const { rail, list, log } = mount({ isDisabled: true });
    send(rail, "pointerdown", 115);
    expect(log).toEqual([]);
    expect(list.scrollTop).toBe(0);
  });
});

describe("keys", () => {
  it("moves with the arrows, opens around the focus, and closes when it leaves", async () => {
    const { rail, list, log, letter } = mount();
    const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    letter("A").focus();
    key("ArrowDown");
    expect(document.activeElement).toBe(letter("B"));
    expect(list.scrollTop).toBe(100);
    key("End");
    expect(log).toEqual(["B", "X"]);
    key("ArrowDown");
    expect(document.activeElement).toBe(letter("X"));
    key("Home");
    expect(list.scrollTop).toBe(0);
    await sleep(700);
    if (letter("A").matches(":focus-visible")) expect(rail.hasAttribute("data-open")).toBe(true);
    expect(rail.hasAttribute("data-active")).toBe(false);
    (document.activeElement as HTMLElement).blur();
    await sleep(600);
    expect(rail.hasAttribute("data-open")).toBe(false);
  });

  it("goes into the section for a click without a pointer", () => {
    const { self, list } = mount();
    self.go("D");
    expect(list.scrollTop).toBe(300);
    expect((document.activeElement as HTMLElement).dataset.indexSection).toBe("D");
  });
});

describe("watch", () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  it("says what is under the top edge, and at the end of the list what was asked for", async () => {
    const { list } = mount();
    const log: string[] = [];
    const watch = watchSections(
      document,
      (section) => log.push(section),
      () => list,
    );
    expect(log).toEqual(["A"]);
    list.scrollTop = 150;
    await frame();
    list.scrollTop = 200;
    await frame();
    list.scrollTop = 230;
    await frame();
    expect(log).toEqual(["A", "B", "C"]);
    // The last screen begins with T.
    list.scrollTop = 99999;
    await frame();
    expect(log.at(-1)).toBe("T");
    watch.reach("W");
    list.dispatchEvent(new Event("scroll"));
    await frame();
    expect(log.at(-1)).toBe("W");
    list.scrollTop -= 10;
    await frame();
    expect(log.at(-1)).toBe("S");
    watch.destroy();
    list.scrollTop = 0;
    await frame();
    expect(log.at(-1)).toBe("S");
  });

  it("knows the scroll padding and sections that came later", async () => {
    const { list } = mount();
    list.style.scrollPaddingTop = "40px";
    list.style.overflowAnchor = "none";
    const log: string[] = [];
    const watch = watchSections(
      document,
      (section) => log.push(section),
      () => list,
    );
    list.scrollTop = 60;
    await frame();
    expect(log).toEqual(["A", "B"]);
    list.querySelector("[data-index-section='B']")!.remove();
    list.dispatchEvent(new Event("scroll"));
    await frame();
    expect(log.at(-1)).toBe("C");
    list.insertAdjacentHTML("afterbegin", '<section data-index-section="new" style="height:300px"></section>');
    list.scrollTop = 0;
    watch.refresh();
    await frame();
    expect(log.at(-1)).toBe("new");
    watch.destroy();
  });
});
