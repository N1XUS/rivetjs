// `attachTerminal` in Chromium when something comes in between: scrolling, folding, another run, the end, each in the middle of the motion.
import { afterEach, expect, it } from "vitest";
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
  const topOf = (index: number) => lines.children[index]!.getBoundingClientRect().top - view.getBoundingClientRect().top;
  const shift = () => new DOMMatrixReadOnly(getComputedStyle(lines).transform).m42;
  return { view, lines, add, line, topOf, shift };
}

it("terminal: scrolled up while the lines still slide, the place is kept when more come and when they rest", async () => {
  const { view, add, topOf, shift } = mount(30);
  add();
  await sleep(50);
  expect(shift()).toBeGreaterThan(0);
  view.scrollTop = -300;
  await frame();
  const place = topOf(12) - shift();
  add(3);
  await frame();
  await frame();
  expect(Math.abs(topOf(12) - shift() - place)).toBeLessThan(1);
  await sleep(600);
  expect(shift()).toBe(0);
  expect(Math.abs(topOf(12) - place)).toBeLessThan(1);
});

it("terminal: let go in the middle, the lines stand at their end and later ones are just there", async () => {
  const { lines, add, topOf } = mount(8);
  add();
  await sleep(50);
  motion!.destroy();
  expect(lines.style.transform).toBe("");
  expect(Math.round(topOf(8))).toBe(80);
  add(2);
  await frame();
  expect(lines.style.transform).toBe("");
  expect(Math.round(topOf(10))).toBe(80);
});

it("terminal: folded, or made wider, in the middle: no motion is left when the next line comes", async () => {
  const { view, add, topOf, shift } = mount(8);
  add();
  await sleep(50);
  view.style.display = "none";
  add();
  await frame();
  view.style.display = "flex";
  expect(shift()).toBe(0);
  expect(Math.round(topOf(9))).toBe(80);
  // The first change after that only finds its place again.
  add();
  await frame();
  add();
  await sleep(50);
  expect(shift()).toBeGreaterThan(0);
  view.style.width = "200px";
  add();
  await frame();
  expect(shift()).toBe(0);
  expect(Math.round(topOf(12))).toBe(80);
});

it("terminal: two runs shortly after each other, each leaves with its own words and nothing stays behind", async () => {
  const { view, lines, line, add } = mount(3);
  lines.replaceChildren(line());
  await Promise.resolve();
  add();
  await sleep(40);
  lines.replaceChildren();
  await Promise.resolve();
  expect([...view.querySelectorAll("[inert]")].map((copy) => copy.textContent)).toEqual(["line 1line 2line 3", "line 4line 5"]);
  await sleep(300);
  expect(view.querySelectorAll("[inert]").length).toBe(0);
  expect(lines.childElementCount).toBe(0);
});
