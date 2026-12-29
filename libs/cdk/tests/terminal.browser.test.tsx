// `attachTerminal` in Chromium: the end stays in view, lines slide, who reads further up keeps the place, a new run lets the old lines go.
import { afterEach, describe, expect, it } from "vitest";
import { attachTerminal, type TerminalController } from "../terminal/index.tsx";

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let motion: TerminalController | undefined;
afterEach(() => {
  motion?.destroy();
  host?.remove();
});

function mount(count: number) {
  host = document.createElement("div");
  host.innerHTML = `<div style="position:relative;display:flex;flex-direction:column-reverse;overflow:auto;height:100px;width:300px;overflow-anchor:none">
<div style="margin-bottom:auto"><div data-lines style="position:relative"></div></div></div>`;
  document.body.append(host);
  const view = host.firstElementChild as HTMLElement;
  const lines = view.querySelector<HTMLElement>("[data-lines]")!;
  let next = 0;
  const line = () => {
    const element = document.createElement("div");
    element.style.height = "20px";
    element.textContent = `line ${++next}`;
    return element;
  };
  const add = (many = 1) => lines.append(...Array.from({ length: many }, line));
  add(count);
  motion = attachTerminal(view, lines);
  const topOf = (index: number) => Math.round(lines.children[index]!.getBoundingClientRect().top - view.getBoundingClientRect().top);
  return { view, lines, add, line, topOf };
}

describe("terminal", () => {
  it("few lines stand at the top, and nothing moves while there is room", async () => {
    const { add, topOf, lines } = mount(2);
    add();
    await frame();
    expect(topOf(0)).toBe(0);
    expect(topOf(2)).toBe(40);
    expect(lines.style.transform).toBe("");
  });

  it("a line too many: the end stays in view, and the others slide up from where they were", async () => {
    const { add, topOf, lines } = mount(5);
    expect(topOf(4)).toBe(80);
    add();
    await Promise.resolve();
    // Before the first picture it still stands where it stood.
    expect(topOf(4)).toBeGreaterThan(74);
    await sleep(600);
    expect(topOf(5)).toBe(80);
    expect(topOf(4)).toBe(60);
    expect(lines.style.transform).toBe("");
  });

  it("the next line comes halfway: the way goes on from its place, without a jump", async () => {
    const { add, topOf } = mount(5);
    add();
    await sleep(60);
    await frame();
    const before = topOf(4);
    add();
    await Promise.resolve();
    expect(Math.abs(topOf(4) - before)).toBeLessThanOrEqual(3);
    await sleep(600);
    expect(topOf(6)).toBe(80);
  });

  it("who has scrolled up to read keeps the place", async () => {
    const { view, add, topOf } = mount(30);
    view.scrollTop = -300;
    await frame();
    const before = topOf(12);
    add(3);
    await frame();
    await frame();
    expect(topOf(12)).toBe(before);
    view.scrollTop = 0;
    add();
    await sleep(600);
    expect(topOf(33)).toBe(80);
  });

  it("very many at once are just there", async () => {
    const { add, topOf, lines } = mount(5);
    add(200);
    await frame();
    expect(topOf(204)).toBe(80);
    expect(lines.style.transform === "" || lines.style.transform === "none").toBe(true);
  });

  it("another run: the old lines leave as a copy that is gone afterwards", async () => {
    const { view, lines, line, topOf } = mount(8);
    lines.replaceChildren(line());
    await Promise.resolve();
    const ghost = view.querySelector<HTMLElement>("[inert]")!;
    expect(ghost.textContent).toContain("line 8");
    expect(topOf(0)).toBe(0);
    await sleep(300);
    expect(view.querySelector("[inert]")).toBeNull();
    expect(lines.children.length).toBe(1);
  });

  it("rows that are emptied before they go, as on a page from the server at its first change, still leave with their words", async () => {
    const { lines, view } = mount(5);
    for (const line of [...lines.children]) line.textContent = "";
    lines.replaceChildren();
    await Promise.resolve();
    const leaving = view.querySelector<HTMLElement>("[inert]")!;
    expect(leaving.textContent).toBe("line 1line 2line 3line 4line 5");
  });
});
