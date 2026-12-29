// `@rivetjs/cdk/code-motion`: digits, frame and result of a code in boxes. Real Chromium; the boxes are plain markup here.
import { afterEach, describe, expect, it } from "vitest";
import { attachCodeMotion } from "../code-motion/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const PARTS = { slot: ".slot", value: ".value", result: ".result", char: ".char", plate: ".plate", mark: "svg" };
const STYLE = `
  .row { position: relative; display: flex; gap: 8px; width: 320px; }
  .slot { position: relative; flex: 1; height: 40px; display: grid; place-items: center; border: 1px solid #ccc; border-radius: 9px; background: #eee; font: 600 18px/24px sans-serif; transition: box-shadow .15s; }
  .slot[data-active] { box-shadow: 0 0 0 2px rgb(0, 0, 255); }
  .row[data-confirmed] .slot { visibility: hidden; }
  .result { position: absolute; inset: 0; display: grid; grid-auto-flow: column; justify-content: center; align-items: center; gap: 4px; color: rgb(0, 128, 0); }
  .plate { position: absolute; inset: 0; background: #cfc; }
`;

let root: HTMLElement;
let motion: { destroy(): void };
const slots = () => [...root.querySelectorAll<HTMLElement>(".slot")].slice(0, 6);
const values = () => slots().map((slot) => slot.querySelector<HTMLElement>(".value:not([data-leaving])"));
const leaving = () => root.querySelectorAll(".value[data-leaving]").length;
const middle = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

function show({ digits = "", css = "", isAnimated = true } = {}): void {
  document.body.innerHTML = `<style>${STYLE}${css}</style><div class="row">${"<div class=slot></div>".repeat(6)}</div>`;
  root = document.querySelector(".row")!;
  type(digits);
  motion = attachCodeMotion(root, PARTS, { isAnimated });
}

/** What the component does: digits in and out, and the box that is typed into. */
function type(text: string): void {
  slots().forEach((slot, i) => {
    const value = slot.querySelector(".value:not([data-leaving])");
    if (!text[i]) value?.remove();
    else if (value) value.textContent = text[i];
    else slot.insertAdjacentHTML("afterbegin", `<div class="value">${text[i]}</div>`);
    slot.toggleAttribute("data-active", i === Math.min(text.length, 5));
  });
}

function confirm(is: boolean, text = "482913"): void {
  root.toggleAttribute("data-confirmed", is);
  root.querySelector(".result:not([data-leaving])")?.remove();
  if (!is) return;
  for (const slot of slots()) slot.removeAttribute("data-active");
  const chars = [...text].map((char) => `<span class="char">${char}</span>`).join("");
  root.insertAdjacentHTML("beforeend", `<div class="result"><i class="plate"></i>${chars}<svg width="20" height="20"><path d="M4 10l4 4 8-8"/></svg></div>`);
}

afterEach(() => {
  motion?.destroy();
  document.body.innerHTML = "";
});

describe("a digit", () => {
  it("comes from above into its box and rests there without a trace", async () => {
    show();
    type("4");
    await wait(40);
    const y = new DOMMatrix(getComputedStyle(values()[0]!).transform).f;
    expect(y).toBeLessThan(-1);
    expect(y).toBeGreaterThanOrEqual(-14);
    await wait(500);
    expect(root.getAnimations({ subtree: true })).toEqual([]);
    expect(root.outerHTML.includes("style=")).toBe(false);
  });

  it("goes down when it is taken back; a copy that nobody reads", async () => {
    show({ digits: "48" });
    type("4");
    await frame();
    expect(leaving()).toBe(1);
    expect(root.querySelector("[data-leaving]")!.getAttribute("aria-hidden")).toBe("true");
    await wait(400);
    expect(leaving()).toBe(0);
  });

  it("another one in its place: the old one leaves, the new one comes", async () => {
    show({ digits: "48" });
    type("49");
    await frame();
    expect([leaving(), values()[1]!.textContent]).toEqual([1, "9"]);
    expect(root.querySelector("[data-leaving]")!.textContent).toBe("8");
  });
});

describe("several at once", () => {
  const first = (element: Element) =>
    element.getAnimations().map((animation) => (animation.effect as KeyframeEffect).getComputedTiming().endTime as number)[0]!;

  it("a paste runs through, 35 ms apart", async () => {
    show();
    type("482913");
    await frame();
    const ends = values().map((value) => first(value!));
    for (let i = 1; i < 6; i++) expect(ends[i]! - ends[i - 1]!).toBeCloseTo(35, 0);
  });

  it("a code taken away leaves last first, 30 ms apart", async () => {
    show({ digits: "482913" });
    type("");
    await frame();
    expect(leaving()).toBe(6);
    const ends = [...root.querySelectorAll("[data-leaving]")].map(first);
    for (let i = 1; i < 6; i++) expect(ends[i - 1]! - ends[i]!).toBeCloseTo(30, 0);
    await wait(700);
    expect(leaving()).toBe(0);
  });
});

describe("the frame", () => {
  const copy = () => [...root.querySelectorAll<HTMLElement>(".slot[aria-hidden]")];

  it("glides to the next box and is the box's own frame again there", async () => {
    show();
    type("4");
    await wait(50);
    expect(copy().length).toBe(1);
    const [a, b] = slots();
    const x = copy()[0]!.getBoundingClientRect().left;
    expect(x).toBeGreaterThan(a!.getBoundingClientRect().left);
    expect(x).toBeLessThan(b!.getBoundingClientRect().left);
    expect(getComputedStyle(copy()[0]!).boxShadow).toContain("rgb(0, 0, 255)");
    expect([a, b].map((slot) => getComputedStyle(slot!).boxShadow)).toEqual(["none", "none"]);
    await wait(600);
    expect(copy().length).toBe(0);
    expect(getComputedStyle(b!).boxShadow).toContain("rgb(0, 0, 255)");
    expect(b!.hasAttribute("style")).toBe(false);
  });

  it("typed on while it moves: one frame, on to the box after", async () => {
    show();
    type("4");
    await wait(50);
    const x = copy()[0]!.getBoundingClientRect().left;
    type("48");
    await frame();
    expect(copy().length).toBe(1);
    expect(copy()[0]!.getBoundingClientRect().left).toBeGreaterThanOrEqual(x);
    await wait(700);
    expect(getComputedStyle(slots()[2]!).boxShadow).toContain("rgb(0, 0, 255)");
    expect(root.innerHTML.includes("style=")).toBe(false);
  });

  it("is gone with the focus", async () => {
    show();
    type("4");
    await frame();
    for (const slot of slots()) slot.removeAttribute("data-active");
    await frame();
    expect(copy().length).toBe(0);
  });
});

describe("the answer", () => {
  it("wrong: the row is pushed once and comes back", async () => {
    show({ digits: "117034" });
    root.setAttribute("data-invalid", "true");
    await wait(60);
    expect(new DOMMatrix(getComputedStyle(root).transform).e).not.toBe(0);
    await wait(700);
    expect(root.style.transform).toBe("");
  });

  it("right: digits come from their boxes, boxes fade, the tick is drawn last", async () => {
    show({ digits: "482913" });
    const from = values().map((value) => middle(value!));
    confirm(true);
    await frame();
    const chars = [...root.querySelectorAll(".char")];
    chars.forEach((char, i) => expect(Math.abs(middle(char) - from[i]!)).toBeLessThan(3));
    expect(getComputedStyle(slots()[0]!).visibility).toBe("visible");
    expect(getComputedStyle(root.querySelector("path")!).opacity).toBe("0");
    await wait(800);
    expect(middle(chars[5]!) - middle(chars[0]!)).toBeLessThan(from[5]! - from[0]! - 40);
    expect(getComputedStyle(slots()[0]!).visibility).toBe("hidden");
    expect(root.getAnimations({ subtree: true })).toEqual([]);
  });

  it("an animation of the app on a digit goes on", async () => {
    show({ css: ".value { animation: wave 1s infinite } @keyframes wave { 50% { opacity: .3 } }" });
    type("4");
    await wait(500);
    expect(values()[0]!.getAnimations().length).toBe(1);
  });

  it("the result has the letters and corners the app gave the boxes", async () => {
    show({ digits: "482913", css: ".slot { font: 700 26px/30px serif; border-radius: 3px }" });
    confirm(true);
    await frame();
    expect(getComputedStyle(root.querySelector(".char")!).fontSize).toBe("26px");
    expect(getComputedStyle(root.querySelector(".plate")!).borderRadius).toBe("3px");
  });

  it("a field again: digits go back to their boxes, and nothing is left over", async () => {
    show({ digits: "482913" });
    confirm(true);
    await wait(800);
    confirm(false);
    await frame();
    expect(root.querySelectorAll(".result[data-leaving]").length).toBe(1);
    expect(getComputedStyle(values()[0]!).visibility).toBe("hidden");
    await wait(900);
    expect(root.querySelectorAll(".result").length).toBe(0);
    expect(getComputedStyle(values()[0]!).visibility).toBe("visible");
  });
});

it("without motion everything is there at once, and the result still looks like the boxes", async () => {
  // The boxes stand still too: their own transition runs when a slow machine paints between two steps, and it is not ours.
  show({ isAnimated: false, css: ".slot { font-size: 26px; transition: none }" });
  type("482913");
  await frame();
  confirm(true);
  await frame();
  expect(root.getAnimations({ subtree: true })).toEqual([]);
  expect(getComputedStyle(root.querySelector(".char")!).fontSize).toBe("26px");
});

it("what is there at first stands still", async () => {
  show({ digits: "4829" });
  await frame();
  expect(root.getAnimations({ subtree: true })).toEqual([]);
});
