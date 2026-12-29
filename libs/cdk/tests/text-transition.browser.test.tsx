// Text transitions in Chromium: the final text at once for everyone who reads the DOM, no leftovers after the motion, no gap
// between rolling rows, momentum of digit wheels, interruption at any moment, reduced motion.
import { afterEach, expect, test, vi } from "vitest";

import { isFalling } from "../text-transition/number.ts";
import { pairLetters, rollNumber, sharedLetters, stopNumberRoll, stopTextSwap, swapText, TEXT_ANIMATIONS } from "../text-transition/index.tsx";
import type { TextAnimationName } from "../text-transition/index.tsx";

const frame = (): Promise<number> => new Promise((done) => requestAnimationFrame(done));
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const stageOf = (el: Element): HTMLElement | null => el.querySelector("[data-text-stage]");

const make = (text: string, style = "font: 16px/24px monospace; display: inline-block", tag = "span"): HTMLElement => {
  const el = document.createElement(tag);
  el.style.cssText = style;
  el.textContent = text;
  document.body.append(el);
  return el;
};
/** Waits until the motion is over. */
const settled = async (el: Element, limit = 4000): Promise<void> => {
  const start = performance.now();
  while (stageOf(el)) {
    if (performance.now() - start > limit) throw new Error("still moving");
    await frame();
  }
};

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  document.body.removeAttribute("dir");
  document.body.removeAttribute("style");
});

for (const [name, animation] of [
  ...(Object.keys(TEXT_ANIMATIONS) as TextAnimationName[]).map((name) => [name, name] as const),
  ["sharedLetters", sharedLetters] as const,
])
  test(`swap ${name}: final text at once, plain text at the end`, async () => {
    const el = make("Save changes");
    const style = el.getAttribute("style");
    swapText(el, "All saved", { animation });
    const stage = stageOf(el)!;
    expect(stage.getAttribute("aria-hidden")).toBe("true");
    expect((el.firstChild as Text).data).toBe("All saved");
    await settled(el);
    expect(el.childNodes).toHaveLength(1);
    expect(el.textContent).toBe("All saved");
    expect(el.getAttribute("style")).toBe(style);
    expect(el.getAnimations({ subtree: true })).toHaveLength(0);
  });

test("swap: the width moves from the old text to the new one", async () => {
  const el = make("Save");
  const from = el.offsetWidth;
  swapText(el, "Save all changes", { animation: "letters" });
  expect(Math.abs(el.offsetWidth - from)).toBeLessThan(2);
  await settled(el);
  const to = el.offsetWidth;
  expect(to).toBeGreaterThan(from * 3);
  swapText(el, "Save");
  await frame();
  expect(el.offsetWidth).toBeGreaterThan(from);
  await settled(el);
  expect(el.offsetWidth).toBe(from);
});

test("swap: letters both texts start with do not move", async () => {
  const el = make("Saving");
  swapText(el, "Saved", { animation: "letters" });
  const [, come] = stageOf(el)!.children as unknown as HTMLElement[];
  const moving = [...come!.children].map((unit) => unit.getAnimations().length);
  expect(moving).toEqual([0, 0, 0, 1, 1]);
  await settled(el);
});

test("swap: of a count only the digit moves, and while the words still arrive it changes in place", async () => {
  const el = make("Movie night: 1 of 4");
  swapText(el, "Movie night: 2 of 4", { animation: "status" });
  const moving = [...stageOf(el)!.children[1]!.children].filter((unit) => unit.getAnimations().length > 0);
  expect(moving.map((unit) => unit.textContent)).toEqual(["2"]);
  await settled(el);
  swapText(el, "Good night: 0 of 3", { animation: "status" });
  await wait(60);
  const words = stageOf(el)!.children[1]!;
  const running = words.children[0]!.getAnimations()[0];
  swapText(el, "Good night: 1 of 3", { animation: "status" });
  expect(stageOf(el)!.children[1]).toBe(words);
  expect(words.textContent).toBe("Good night: 1 of 3");
  expect(words.children[0]!.getAnimations()[0]).toBe(running);
  expect((el.firstChild as Text).data).toBe("Good night: 1 of 3");
  await settled(el);
  expect(el.textContent).toBe("Good night: 1 of 3");
});

test("swap status: the old words are gone before the new ones can be read", async () => {
  const el = make("All devices are online");
  swapText(el, "Changed by hand", { animation: "status" });
  const [out, come] = [...stageOf(el)!.children] as HTMLElement[];
  for (const animation of el.getAnimations({ subtree: true })) {
    animation.pause();
    animation.currentTime = 180;
  }
  const seen = (layer: HTMLElement) => Math.max(...[...layer.children].map((unit) => Number(getComputedStyle(unit).opacity)));
  expect(seen(out!)).toBeLessThan(0.05);
  expect(seen(come!)).toBeLessThan(0.95);
  stopTextSwap(el);
});

test("swap roll: old and new rows stay one row apart, no gap and no overlap", async () => {
  const el = make("Monday");
  swapText(el, "Friday", { animation: "roll" });
  const [out, come] = stageOf(el)!.children as unknown as HTMLElement[];
  for (let i = 0; i < 12; i++) {
    await frame();
    if (!come!.isConnected) break;
    [...out!.children].forEach((unit, n) => {
      const gap = come!.children[n]!.getBoundingClientRect().top - unit.getBoundingClientRect().bottom;
      expect(Math.abs(gap)).toBeLessThan(0.6);
    });
  }
  await settled(el);
});

test("swap: interrupted, it goes on from what is on screen", async () => {
  const el = make("One");
  swapText(el, "Two", { animation: { by: "text", duration: 400, from: { y: "20px" } } });
  await wait(120);
  const second = stageOf(el)!.children[1]!.firstElementChild!;
  const before = second.getBoundingClientRect().top;
  const opacity = Number(getComputedStyle(second).opacity);
  swapText(el, "Three", { animation: { by: "text", duration: 400, from: { y: "20px" } } });
  expect(Math.abs(second.getBoundingClientRect().top - before)).toBeLessThan(1);
  expect(Math.abs(Number(getComputedStyle(second).opacity) - opacity)).toBeLessThan(0.1);
  expect(el.firstChild!.textContent).toBe("Three");
  for (const text of ["Four", "Five", "Six", "Seven"]) {
    swapText(el, text, { animation: "roll" });
    await wait(40);
  }
  expect(stageOf(el)!.childElementCount).toBeLessThanOrEqual(4);
  await settled(el);
  expect(el.innerHTML).toBe("Seven");
});

test("swap: long text moves by words, several lines and right-to-left as a whole", async () => {
  const long = "A long sentence that has far more letters than anyone wants to see moving one by one";
  const el = make("Short", "font: 16px/24px monospace; display: inline-block; white-space: nowrap");
  swapText(el, long, { animation: "letters" });
  expect(stageOf(el)!.children[1]!.childElementCount).toBe(long.split(" ").length);
  stopTextSwap(el);
  const block = make(long, "font: 16px/24px monospace; display: block; width: 200px");
  swapText(block, `${long}.`, { animation: "letters" });
  expect(stageOf(block)!.children[1]!.childElementCount).toBe(1);
  expect(block.offsetWidth).toBe(200);
  stopTextSwap(block);
  const rtl = make("שלום");
  swapText(rtl, "תודה", { animation: "letters" });
  expect(stageOf(rtl)!.children[1]!.childElementCount).toBe(1);
});

test("swap: stop leaves the final text", () => {
  const el = make("One");
  swapText(el, "Two");
  stopTextSwap(el);
  expect(el.innerHTML).toBe("Two");
});

test("swap: the moving text follows the colour of its parent", async () => {
  const el = make("Copy");
  swapText(el, "Copied");
  document.body.style.color = "rgb(0, 128, 0)";
  expect(getComputedStyle(stageOf(el)!).getPropertyValue("-webkit-text-fill-color")).toBe("rgb(0, 128, 0)");
  document.body.style.color = "";
  await settled(el);
});

const lettersIn = (text: string): string[] => Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
/** Letters of `to` that come from `from`, in the order of `to`. */
const paired = (from: string, to: string): string => {
  const pairs = pairLetters(lettersIn(from), lettersIn(to));
  return lettersIn(to)
    .filter((_, j) => pairs.has(j))
    .join("");
};

test("pairs: equal letters wherever they are, the same order first, then the nearest", () => {
  expect(paired("Зберегти", "Завантаження")).toBe("Зте");
  expect(paired("Listen", "Silent")).toBe("ient");
  expect(paired("Load", "Кнопка")).toBe("");
  // Case counts, spaces do not travel.
  expect(paired("a b", "B a")).toBe("a");
  // A letter is used once; of two equal ones the nearest goes.
  expect([...pairLetters([..."abba"], [..."ab"])]).toEqual([
    [0, 0],
    [1, 1],
  ]);
  expect([...pairLetters([..."xoxo"], [..."o"])]).toEqual([[0, 1]]);
  expect(new Set(pairLetters([..."banana"], [..."ananas"]).values()).size).toBe(5);
  // Whole graphemes: a family and an accent written on its own.
  const family = "\u{1f468}\u200d\u{1f469}\u200d\u{1f467}";
  expect(paired(`${family} e\u0301`, `e\u0301 ${family}`)).toBe(`e\u0301${family}`);
  expect(paired("e\u0301", "e")).toBe("");
});

/** Middle of a letter from the left edge of the element. */
const middleOf = (el: Element, unit: Element): { x: number; y: number } => {
  const box = unit.getBoundingClientRect();
  const zero = el.getBoundingClientRect();
  return { x: box.left + box.width / 2 - zero.left, y: box.top + box.height / 2 - zero.top };
};
/** Stops the whole motion at `ms`. */
const hold = (el: Element, ms: number): void => {
  for (const animation of el.getAnimations({ subtree: true })) {
    animation.pause();
    animation.currentTime = ms;
  }
};

test("swap shared: equal letters start where they stood and pass each other over and under the line", async () => {
  const el = make("Listen");
  const letter = el.getBoundingClientRect().width / 6;
  swapText(el, "Silent", { animation: sharedLetters });
  const units = [...stageOf(el)!.children[1]!.children];
  hold(el, 0);
  // L i s t e n -> S i l e n t: only `t` changes its order.
  expect(units.map((unit) => Math.round((middleOf(el, unit).x - letter / 2) / letter))).toEqual([0, 1, 2, 4, 5, 3]);
  expect(units.map((unit) => Number(getComputedStyle(unit).opacity) > 0)).toEqual([false, true, false, true, true, true]);
  hold(el, 120);
  const line = middleOf(el, units[1]!).y;
  expect(middleOf(el, units[5]!).y - line).toBeLessThan(-2);
  expect(middleOf(el, units[5]!).y - line).toBeGreaterThan(-3.5);
  expect(middleOf(el, units[3]!).y - line).toBeGreaterThan(2);
  // Never two of the same letter.
  const old = [...stageOf(el)!.children[0]!.children].filter((unit) => getComputedStyle(unit).visibility === "visible");
  expect(old.map((unit) => unit.textContent).join("")).toBe("Ls");
  stopTextSwap(el);
  expect(el.innerHTML).toBe("Silent");
});

test("swap shared: a change half way starts from the place, height and opacity of every letter", async () => {
  const el = make("Listen");
  swapText(el, "Silent", { animation: sharedLetters });
  hold(el, 110);
  const seen = new Map(
    [...stageOf(el)!.children[1]!.children].map((unit) => [unit.textContent!, { ...middleOf(el, unit), opacity: getComputedStyle(unit).opacity }]),
  );
  swapText(el, "Tinsel", { animation: sharedLetters });
  const units = [...stageOf(el)!.lastElementChild!.children];
  hold(el, 0);
  for (const unit of units.filter((each) => "inel".includes(each.textContent!))) {
    const before = seen.get(unit.textContent!)!;
    const now = middleOf(el, unit);
    expect(Math.abs(now.x - before.x)).toBeLessThan(0.6);
    expect(Math.abs(now.y - before.y)).toBeLessThan(0.6);
    expect(Math.abs(Number(getComputedStyle(unit).opacity) - Number(before.opacity))).toBeLessThan(0.05);
  }
  stopTextSwap(el);
  expect(el.innerHTML).toBe("Tinsel");
});

test("swap shared: without equal letters the whole word changes; joined scripts and counts as before", async () => {
  const el = make("Load");
  swapText(el, "Fits", { animation: sharedLetters });
  hold(el, 0);
  const come = stageOf(el)!.children[1]!.firstElementChild!;
  expect(new DOMMatrix(getComputedStyle(come).transform).m42).toBeCloseTo(8, 1);
  stopTextSwap(el);
  const near = make("Load");
  swapText(near, "Loft", { animation: sharedLetters });
  hold(near, 0);
  // Beside letters that stay the others move half as far.
  expect(new DOMMatrix(getComputedStyle(stageOf(near)!.children[1]!.lastElementChild!).transform).m42).toBeCloseTo(4, 1);
  stopTextSwap(near);
  for (const [from, to] of [
    ["\u0633\u0644\u0627\u0645", "\u0645\u0644\u0627\u0643"],
    ["\u0938\u0939\u0947\u091c\u0947\u0902", "\u0938\u092e\u093e\u092a\u094d\u0924"],
  ] as const) {
    const joined = make(from);
    swapText(joined, to, { animation: sharedLetters });
    expect(stageOf(joined)!.children[1]!.childElementCount).toBe(1);
    stopTextSwap(joined);
  }
  const count = make("Movie night: 1 of 4");
  swapText(count, "Movie night: 4 of 1", { animation: sharedLetters });
  const moving = [...stageOf(count)!.children[1]!.children].filter((unit) => unit.getAnimations().length > 0);
  expect(moving.map((unit) => unit.textContent)).toEqual(["4", "1"]);
  stopTextSwap(count);
});

test("swap shared: right-to-left page, scaled page, reduced motion", async () => {
  document.body.dir = "rtl";
  document.body.style.scale = "2";
  const el = make("Listen now");
  const before = [...el.textContent!].map((_, i) => {
    const range = document.createRange();
    range.setStart(el.firstChild!, i);
    range.setEnd(el.firstChild!, i + 1);
    return range.getBoundingClientRect().left;
  });
  const right = el.getBoundingClientRect().right;
  swapText(el, "Silent", { animation: sharedLetters });
  hold(el, 0);
  const i = stageOf(el)!.lastElementChild!.children[1]!.getBoundingClientRect().left;
  expect(Math.abs(i - before[1]! - (el.getBoundingClientRect().right - right))).toBeLessThan(1);
  // Latin letters keep their order in a right-to-left page.
  expect([...stageOf(el)!.lastElementChild!.children].slice(1, 3).map((unit) => Math.sign(unit.getBoundingClientRect().left - i))).toEqual([0, 1]);
  stopTextSwap(el);
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: query.includes("reduce") }) as MediaQueryList);
  const still = make("Listen");
  swapText(still, "Silent", { animation: sharedLetters });
  expect(still.innerHTML).toBe("Silent");
});

/** Where each letter of the plain text stands, from the right edge of `el`. */
const lettersOf = (el: HTMLElement): number[] =>
  [...el.textContent!].map((_, i) => {
    const range = document.createRange();
    range.setStart(el.firstChild!, i);
    range.setEnd(el.firstChild!, i + 1);
    return el.getBoundingClientRect().right - range.getBoundingClientRect().right;
  });

for (const [from, to] of [
  ["Offline", "640 Mbps"],
  ["640 Mbps", "Offline"],
  ["12 rooms", "7 rooms"],
  ["Save", "20.5kW"],
  ["12:30", "5m 30s"],
  ["Room 4", "Room 12"],
] as const)
  for (const animation of ["letters", "roll", "pop"] as const)
    test(`swap ${animation}: "${from}" to "${to}" in a right-to-left page, every letter where the browser puts it`, () => {
      document.body.dir = "rtl";
      const places = [from, to].map((text) => lettersOf(make(text)));
      const el = make(from);
      swapText(el, to, { animation });
      const right = el.getBoundingClientRect().right;
      [...stageOf(el)!.children].forEach((layer, n) => {
        let at = 0;
        for (const unit of layer.children) {
          const text = unit.textContent!;
          const range = document.createRange();
          [...text].forEach((letter, i) => {
            range.setStart(unit.firstChild!, i);
            range.setEnd(unit.firstChild!, i + 1);
            // `pop` scales from the middle: its words are compared by their middle.
            if (letter !== " " && animation !== "pop")
              expect(right - range.getBoundingClientRect().right, `${letter} of layer ${n}`).toBeCloseTo(places[n]![at + i]!, 0);
          });
          if (animation === "pop") {
            const own = unit.getBoundingClientRect();
            const mine = places[n]!.slice(at, at + text.length);
            const width = parseFloat(getComputedStyle(unit).width) / text.length;
            expect(right - (own.left + own.right) / 2, `${text} of layer ${n}`).toBeCloseTo((Math.min(...mine) + Math.max(...mine) + width) / 2, 0);
          }
          at += text.length;
        }
      });
      stopTextSwap(el);
    });

for (const [from, to] of [
  ["12 rooms", "17 rooms"],
  ["640 Mbps", "655 Mbps"],
  ["-5", "-8"],
  ["$20.50", "$24.50"],
  ["18%", "23%"],
  ["1,204", "1,316"],
  ["Room 4", "Room 9"],
] as const)
  test(`roll: "${from}" to "${to}" in a right-to-left page, digits where the browser puts them`, () => {
    document.body.dir = "rtl";
    const places = lettersOf(make(to));
    const el = make(from);
    rollNumber(el, to);
    const right = el.getBoundingClientRect().right;
    const wheels = [...stageOf(el)!.children].filter((column) => column.childElementCount === 2);
    const digits = [...to].flatMap((letter, i) => (/\d/.test(letter) ? [places[i]!] : []));
    expect(wheels.map((wheel) => Math.round(right - wheel.getBoundingClientRect().right) || 0)).toEqual(digits.map((place) => Math.round(place) || 0));
    stopNumberRoll(el);
  });

test("roll: a number that gets longer or shorter in a right-to-left page keeps its order", () => {
  document.body.dir = "rtl";
  for (const [from, to, order] of [
    ["9 rooms", "12 rooms", "rooms 12"],
    ["1,204 kg", "980 kg", "kg 1,980"],
  ] as const) {
    const el = make(from);
    rollNumber(el, to, { motion: "step" });
    const columns = [...stageOf(el)!.children] as HTMLElement[];
    const shown = columns.sort((a, b) => Number(a.style.order) - Number(b.style.order)).map((column) => column.lastElementChild!.textContent);
    expect(shown.filter((text) => /[a-z ]/.test(text!)).join(""), to).toBe(order.replace(/[\d,]/g, ""));
    // Letters first, then every digit, also the one that goes.
    expect(
      shown.findIndex((text) => /\d/.test(text!)),
      to,
    ).toBeGreaterThan(shown.findLastIndex((text) => /[a-z]/.test(text!)));
    stopNumberRoll(el);
  }
});

test("swap: `keep` equal letters at the start stand still, also when the change comes half way", async () => {
  const recipe = { by: "letter", duration: 200, from: { y: "9px" }, keep: 3 } as const;
  const el = make("Зберегти");
  swapText(el, "Завантаження", { animation: recipe });
  expect(stageOf(el)!.children[1]!.children[0]!.getAnimations()).toHaveLength(1);
  stopTextSwap(el);
  const save = make("Save");
  swapText(save, "Saving", { animation: recipe });
  await wait(60);
  swapText(save, "Saved", { animation: recipe });
  const come = stageOf(save)!.lastElementChild!;
  expect([...come.children].map((unit) => unit.getAnimations().length)).toEqual([0, 0, 0, 1, 1]);
  await settled(save);
  expect(save.innerHTML).toBe("Saved");
});

const wheels = (el: Element): HTMLElement[] => [...stageOf(el)!.children].filter((node) => node.childElementCount === 2) as HTMLElement[];
/** Position of a wheel in digits. */
const digitOf = (wheel: HTMLElement): number =>
  Number(wheel.firstElementChild!.textContent) - new DOMMatrix(getComputedStyle(wheel.firstElementChild!).transform).m42 / wheel.offsetHeight;

const NUMBER = "font: 16px/24px monospace; display: inline-block; font-kerning: none; font-variant-numeric: tabular-nums";

test("roll: final number at once, plain text at the end, same size", async () => {
  const el = make("$1,284.50", NUMBER);
  const style = el.getAttribute("style");
  rollNumber(el, "$1,390.75", { value: 1390.75, previousValue: 1284.5 });
  expect((el.firstChild as Text).data).toBe("$1,390.75");
  expect(stageOf(el)!.getAttribute("aria-hidden")).toBe("true");
  await settled(el);
  expect(el.innerHTML).toBe("$1,390.75");
  expect(el.getAttribute("style")).toBe(style);
});

test("roll: the first frame shows the old number where the text stood", async () => {
  const el = make("1,284", NUMBER);
  const width = el.getBoundingClientRect().width;
  rollNumber(el, "1,285");
  expect(Math.abs(stageOf(el)!.getBoundingClientRect().width - width)).toBeLessThan(0.5);
  expect(wheels(el).map((wheel) => wheel.firstElementChild!.textContent)).toEqual(["1", "2", "8", "4"]);
  await settled(el);
  expect(Math.abs(el.getBoundingClientRect().width - width)).toBeLessThan(0.5);
});

/** Box of the text inside `node`, not of the element around it. */
const textBox = (node: Node): DOMRect => {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
};

test("roll: digits stand exactly where the text stands, with any line height", async () => {
  for (const line of ["24px", "1", "2.5"]) {
    const el = make("128", `font: 600 40px/${line} sans-serif; display: inline-block; font-kerning: none; font-variant-numeric: tabular-nums`);
    const rest = textBox(el.firstChild!);
    rollNumber(el, "129");
    const digit = textBox(wheels(el)[0]!.firstElementChild!.firstChild!);
    expect(Math.abs(digit.top - rest.top)).toBeLessThan(0.1);
    expect(Math.abs(digit.left - rest.left)).toBeLessThan(0.1);
    stopNumberRoll(el);
  }
});

/** Is a 1 narrower than a 0 in the fonts of this machine? */
const uneven = (): boolean => {
  const [one, zero] = ["1", "0"].map((digit) => {
    const el = make(digit, UNEVEN);
    const { width } = el.getBoundingClientRect();
    el.remove();
    return width;
  }) as [number, number];
  return zero - one > 1;
};
const UNEVEN = "font: 40px/1.2 system-ui, 'Lato', sans-serif; display: inline-block; font-kerning: none; font-variant-numeric: proportional-nums";

for (const motion of ["turn", "step"] as const)
  test(`roll: digits of different widths push their neighbours over, they do not jump (${motion})`, async ({ skip }) => {
    if (!uneven()) skip("no font with such digits here");
    const el = make("0.0 kg", UNEVEN);
    const rest = el.getBoundingClientRect().width;
    const unit = (): number => {
      const letters = [...(stageOf(el)?.children ?? [])].filter((column) => column.lastElementChild!.textContent === "g");
      return letters.length ? textBox(letters[0]!).right : textBox(el.firstChild!).right;
    };
    const places = [unit()];
    rollNumber(el, "1.1 kg", { motion });
    places.push(unit());
    expect(Math.abs(places[1]! - places[0]!)).toBeLessThan(0.3);
    expect(Math.abs(el.getBoundingClientRect().width - rest)).toBeLessThan(0.3);
    while (stageOf(el)) {
      await frame();
      places.push(unit());
    }
    const way = places.at(-1)! - places[0]!;
    expect(way).toBeLessThan(-2);
    const steps = places.slice(1).map((place, i) => Math.abs(place - places[i]!));
    expect(Math.max(...steps)).toBeLessThan(Math.abs(way) * 0.6);
    expect(steps.at(-1)).toBeLessThan(0.3);
    expect(el.innerHTML).toBe("1.1 kg");
  });

test("roll: a new column opens beside the others, not over them", async () => {
  const el = make("98", NUMBER);
  rollNumber(el, "105");
  await wait(50);
  const [hundreds, tens] = wheels(el) as [HTMLElement, HTMLElement];
  expect(hundreds.firstElementChild!.textContent).toBe("1");
  expect(Math.abs(hundreds.getBoundingClientRect().right - tens.getBoundingClientRect().left)).toBeLessThan(0.5);
  await settled(el);
});

test("roll: more digits widen the number step by step", async () => {
  const el = make("999", NUMBER);
  const from = el.getBoundingClientRect().width;
  rollNumber(el, "1,000");
  await frame();
  expect(el.getBoundingClientRect().width - from).toBeLessThan(8);
  let widest = 0;
  while (stageOf(el)) {
    widest = Math.max(widest, el.getBoundingClientRect().width);
    await frame();
  }
  const to = el.getBoundingClientRect().width;
  expect(to).toBeGreaterThan(from + 15);
  expect(widest).toBeLessThan(to + 1);
  rollNumber(el, "98");
  await settled(el);
  expect(el.innerHTML).toBe("98");
});

test("roll: down turns down, up turns up", async () => {
  const el = make("50", NUMBER);
  rollNumber(el, "49");
  await wait(60);
  // From 0 back over 9: the row above, not all the way round.
  expect(digitOf(wheels(el)[1]!)).toBeGreaterThan(9);
  await settled(el);
  rollNumber(el, "50");
  await wait(60);
  expect(digitOf(wheels(el)[1]!)).toBeGreaterThan(9);
  await settled(el);
});

test("roll: a new value keeps the speed of the wheels", async () => {
  const el = make("0", NUMBER);
  rollNumber(el, "8");
  let last = 0;
  let speed = 0;
  let time = performance.now();
  for (let i = 0; i < 8; i++) {
    const now = await frame();
    const at = digitOf(wheels(el)[0]!);
    speed = (at - last) / Math.max(1, now - time);
    last = at;
    time = now;
  }
  expect(speed).toBeGreaterThan(0);
  rollNumber(el, "9");
  // No jump and no restart: the wheel stands where it was and turns on in the next frames.
  expect(Math.abs(digitOf(wheels(el)[0]!) - last)).toBeLessThan(0.01);
  await frame();
  await frame();
  expect(digitOf(wheels(el)[0]!)).toBeGreaterThan(last);
  await settled(el);
  expect(el.innerHTML).toBe("9");
});

test("roll: no wheel is faster than the eye", async () => {
  const el = make("0,000,000", NUMBER);
  rollNumber(el, "9,999,999");
  let before = wheels(el).map(digitOf);
  let time = await frame();
  while (stageOf(el)) {
    const now = await frame();
    if (!stageOf(el)) break;
    const next = wheels(el).map(digitOf);
    const frames = Math.max(1, (now - time) / (1000 / 60));
    next.forEach((at, i) => expect(Math.abs(at - before[i]!)).toBeLessThan(0.65 * frames + 0.7));
    before = next;
    time = now;
  }
});

test("roll: other digits, a changed sign, text without digits", async () => {
  const arabic = make("١٢", NUMBER);
  rollNumber(arabic, "١٣");
  await settled(arabic);
  expect(arabic.innerHTML).toBe("١٣");
  const signed = make("-5%", NUMBER);
  rollNumber(signed, "+12%", { value: 0.12, previousValue: -0.05 });
  await settled(signed);
  expect(signed.innerHTML).toBe("+12%");
  const none = make("–", NUMBER);
  rollNumber(none, "42");
  expect(none.innerHTML).toBe("42");
});

/** The two rows and the holder of a stepping column. */
const steps = (el: Element): HTMLElement[] => [...stageOf(el)!.children] as HTMLElement[];
const shiftOf = (node: Element): number => new DOMMatrix(getComputedStyle(node).transform).m42;

test("step: goes straight to the next digit, only what changed moves, one after the other", async () => {
  const el = make("€12.00", NUMBER);
  const style = el.getAttribute("style");
  const width = el.getBoundingClientRect().width;
  rollNumber(el, "€86.40", { motion: "step", stagger: 60 });
  const columns = steps(el);
  const started = new Map<number, number>();
  const seen = new Set<string>();
  while (stageOf(el)) {
    const now = await frame();
    if (!stageOf(el)) break;
    columns.forEach((column, i) => {
      seen.add(`${i}${column.children[0]!.textContent}`).add(`${i}${column.children[1]!.textContent}`);
      if (!started.has(i) && Math.abs(shiftOf(column.children[0]!)) > 0.01) started.set(i, now);
    });
    expect(Math.abs(el.getBoundingClientRect().width - width)).toBeLessThan(0.5);
  }
  expect([...started.keys()]).toEqual([1, 2, 4]);
  expect(started.get(2)! - started.get(1)!).toBeGreaterThan(30);
  expect(started.get(4)! - started.get(2)!).toBeGreaterThan(30);
  // 1 → 8 without the digits in between.
  expect([...seen].filter((text) => text.startsWith("1")).sort()).toEqual(["11", "18", "1\u200b"]);
  expect(el.innerHTML).toBe("€86.40");
  expect(el.getAttribute("style")).toBe(style);
});

test("step: a delay holds the whole number back, a new value under way keeps the speed", async () => {
  const el = make("10", NUMBER);
  rollNumber(el, "20", { motion: "step", delay: 150 });
  await wait(80);
  expect(shiftOf(steps(el)[0]!.children[0]!)).toBeCloseTo(0);
  await wait(130);
  const column = steps(el)[0]!;
  const before = shiftOf(column.children[1]!);
  expect(before).toBeGreaterThan(0.1);
  expect(before).toBeLessThan(23);
  rollNumber(el, "30", { motion: "step", delay: 150 });
  // 2 is on its way in: it stays the second row and 3 comes after it.
  expect(column.children[1]!.textContent).toBe("2");
  expect(Math.abs(shiftOf(column.children[1]!) - before)).toBeLessThan(0.1);
  await settled(el);
  expect(el.innerHTML).toBe("30");
});

test("step: a typed number keeps its digits from the start, the new one joins at the end", async () => {
  const el = make("€1,234", NUMBER);
  rollNumber(el, "€12,345", { motion: "step", align: "start" });
  const texts = steps(el).map((column) => column.lastElementChild!.textContent);
  expect(texts.filter((text) => text !== ",").join("")).toBe("€12345");
  // No digit turns: only the last one and the two commas do.
  const turning = steps(el).filter((column) => column.children[0]!.textContent === "\u200b" || column.children[1]!.textContent === "\u200b");
  await frame();
  await frame();
  const moving = steps(el).filter((column) => Math.abs(shiftOf(column.children[0]!)) > 0.001);
  expect(moving.map((column) => column.lastElementChild!.textContent).sort()).toEqual([",", ",", "5"]);
  expect(turning.length).toBeGreaterThan(0);
  await settled(el);
  rollNumber(el, "€1,234", { motion: "step", align: "start" });
  await settled(el);
  expect(el.innerHTML).toBe("€1,234");
});

test("step: a digit that goes keeps its place behind the currency sign", async () => {
  const el = make("€21.60", NUMBER);
  rollNumber(el, "€0.00", { motion: "step", delay: 80 });
  expect(steps(el).map((column) => column.lastElementChild!.textContent)[0]).toBe("€");
  const [sign, tens, units] = steps(el).map((column) => column.getBoundingClientRect().left) as [number, number, number];
  expect(sign).toBeLessThan(tens);
  expect(tens).toBeLessThan(units);
  await settled(el);
  expect(el.innerHTML).toBe("€0.00");
});

for (const [way, values] of [
  ["up", ["8 %", "19 %", "24 %", "35 %", "44 %", "55 %", "64 %", "75 %", "84 %", "95 %", "100 %"]],
  ["down", ["100 %", "95 %", "84 %", "75 %", "64 %", "55 %", "44 %", "35 %", "24 %", "19 %", "8 %"]],
] as const)
  for (const ms of [40, 90, 160])
    test(`step: every digit goes ${way} with the number, a new value every ${ms} ms`, async () => {
      const el = make(values[0], NUMBER);
      const wrong: string[] = [];
      let last = new Map<Element, [string, number]>();
      let right = 0;
      const look = (): void => {
        const now = new Map<Element, [string, number]>();
        for (const column of stageOf(el) ? steps(el) : [])
          for (const face of [...column.children].slice(0, 2)) if (/\d/.test(face.textContent!)) now.set(face, [face.textContent!, shiftOf(face)]);
        for (const [face, [text, at]] of now) {
          const before = last.get(face);
          // Another row in the same element is no movement.
          if (before?.[0] !== text || Math.abs(at - before[1]) > 0.6) continue;
          const by = way === "up" ? before[1] - at : at - before[1];
          // Half a pixel back: the end of a spring.
          if (by < -0.5) wrong.push(`${text} by ${by.toFixed(2)}`);
          else if (by > 0.02) right++;
        }
        last = now;
      };
      let isOn = true;
      const loop = (): void => (look(), void (isOn && requestAnimationFrame(loop)));
      loop();
      for (const text of values.slice(1)) {
        rollNumber(el, text, { motion: "step" });
        await new Promise((resolve) => setTimeout(resolve, ms));
      }
      await new Promise((resolve) => setTimeout(resolve, 700));
      isOn = false;
      expect(right).toBeGreaterThan(20);
      expect(wrong).toEqual([]);
      expect(el.textContent).toBe(values.at(-1));
    });

test("step: of a duration only the digits move, up with the value, the words stay in place", async () => {
  const el = make("1 h 59 min", NUMBER);
  rollNumber(el, "2 h 0 min", { motion: "step", value: 120, previousValue: 119 });
  expect((el.firstChild as Text).data).toBe("2 h 0 min");
  const columns = steps(el);
  const letters = columns.filter((column) => /[a-z]/.test(column.lastElementChild!.textContent!));
  expect(letters.map((column) => column.lastElementChild!.textContent).join("")).toBe("hmin");
  let highest = 0;
  while (stageOf(el)) {
    // The words do not turn, the hour turns up: the old digit leaves over the top.
    for (const column of letters) expect(Math.abs(shiftOf(column.children[0]!))).toBeLessThan(0.01);
    highest = Math.min(highest, shiftOf(columns[0]!.children[0]!));
    expect(shiftOf(columns[0]!.children[0]!)).toBeLessThan(0.3);
    await frame();
  }
  expect(highest).toBeLessThan(-0.5);
  expect(el.innerHTML).toBe("2 h 0 min");
  rollNumber(el, "59 min", { motion: "step", value: 59 });
  await settled(el);
  expect(el.innerHTML).toBe("59 min");
});

test("step: when the first number comes, the last one keeps its place", async () => {
  const el = make("59 min", NUMBER);
  rollNumber(el, "1 h 10 min", { motion: "step", value: 70, previousValue: 59 });
  // One column for each character: "59 min" turns on in its own, nothing of it leaves.
  expect(steps(el).length).toBe("1 h 10 min".length);
  await settled(el);
  expect(el.innerHTML).toBe("1 h 10 min");
});

test("step: ten changes a second end on the last one", async () => {
  const el = make("101.20", NUMBER);
  for (const text of ["101.25", "101.18", "99.90", "100.02", "1,000.02", "999.99"]) {
    rollNumber(el, text, { motion: "step", stagger: 26 });
    await wait(70);
  }
  await settled(el);
  expect(el.innerHTML).toBe("999.99");
});

test("step: below zero a number that grows goes up too, a first value in cents is not compared with dollars", async () => {
  const wayOf = async (from: string, to: string, options: { value?: number; previousValue?: number } = {}): Promise<string> => {
    const el = make(from, NUMBER);
    rollNumber(el, to, { motion: "step", ...options });
    const old = [...el.querySelectorAll<HTMLElement>("[data-text-stage] > span > span")].find(
      (face) => shiftOf(face) === 0 && /\d/.test(face.textContent!) && from.includes(face.textContent!),
    )!;
    const text = old.textContent;
    await wait(60);
    const at = [...el.querySelectorAll<HTMLElement>("[data-text-stage] > span > span")].find(
      (face) => face.textContent === text && face.style.visibility !== "hidden",
    )!;
    const way = shiftOf(at) < 0 ? "up" : "down";
    stopNumberRoll(el);
    return way;
  };
  expect(await wayOf("5", "7")).toBe("up");
  expect(await wayOf("7", "5")).toBe("down");
  expect(await wayOf("\u22125", "\u22122")).toBe("up");
  expect(await wayOf("-2", "-5")).toBe("down");
  expect(await wayOf("$7", "$5", { value: 500 })).toBe("down");
  expect(await wayOf("$5", "$7", { value: 0.07 })).toBe("up");
});

test("swap: a number in a text that gets smaller comes from above, one that grows from below", async () => {
  const wayOf = (from: string, to: string, animation: "status" | "roll" | "blur"): string => {
    const el = make(from);
    swapText(el, to, { animation });
    const units = [...stageOf(el)!.children].at(-1)!.children;
    const moving = [...units].find((unit) => Math.abs(shiftOf(unit)) > 1)!;
    const way = shiftOf(moving) > 0 ? "up" : "down";
    stopTextSwap(el);
    return way;
  };
  for (const animation of ["status", "roll", "blur"] as const) {
    expect(wayOf("2 / 8", "3 / 8", animation)).toBe("up");
    expect(wayOf("3 / 8", "2 / 8", animation)).toBe("down");
    expect(wayOf("in 12 min", "in 9 min", animation)).toBe("down");
    expect(wayOf("10:30", "9:59", animation)).toBe("down");
    // Other words: no number to compare.
    expect(wayOf("Step 3", "Page 2", animation)).toBe("up");
  }
});

test("swap: a rolling number that turns round halfway never shows two rows in one place", async () => {
  const el = make("in 12 min");
  for (const text of ["in 14 min", "in 11 min", "in 13 min", "in 10 min"]) {
    swapText(el, text, { animation: "roll" });
    await wait(130);
    const units = [...stageOf(el)!.children].map((layer) => layer.children[4] as HTMLElement).filter((unit) => unit.style.visibility !== "hidden");
    const places = units.map(shiftOf).sort((a, b) => a - b);
    expect(places.some((place) => Math.abs(place) < 24)).toBe(true);
    for (let i = 1; i < places.length; i++) expect(places[i]! - places[i - 1]!).toBeGreaterThan(20);
  }
  await settled(el);
  expect(el.innerHTML).toBe("in 10 min");
});

test("isFalling: numbers in any writing", () => {
  const cases: [string, string, boolean][] = [
    ["$1,000.00", "$999.00", true],
    ["1.284,50 \u20ac", "1.284,60 \u20ac", false],
    ["3.9 km", "3.12 km", true],
    ["\u0661\u0662", "\u0661\u0661", true],
    ["\u22122 \u00b0C", "\u22125 \u00b0C", true],
    ["2-5 days", "2-4 days", true],
    ["2-5 days", "3-4 days", false],
    ["Room 8", "Hall 3", false],
    ["Send", "Sent", false],
    ["8", "8", false],
  ];
  for (const [from, to, falls] of cases) expect(isFalling(from, to), `${from} to ${to}`).toBe(falls);
});

test("turn: delay and stagger work for wheels too", async () => {
  const el = make("11", NUMBER);
  rollNumber(el, "22", { delay: 60, stagger: 80 });
  await wait(110);
  const [tens, units] = wheels(el) as [HTMLElement, HTMLElement];
  expect(digitOf(tens)).toBeGreaterThan(1);
  expect(digitOf(units)).toBe(1);
  await settled(el);
  expect(el.innerHTML).toBe("22");
});

test("roll: stop and removal end the motion", async () => {
  const el = make("10", NUMBER);
  rollNumber(el, "20");
  stopNumberRoll(el);
  expect(el.innerHTML).toBe("20");
  rollNumber(el, "30");
  el.remove();
  await frame();
  await frame();
  expect(el.innerHTML).toBe("30");
});

test("reduced motion: both change at once", () => {
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ ...real(query), matches: query.includes("reduced-motion") }) as MediaQueryList);
  const el = make("One");
  swapText(el, "Two", { animation: "pop" });
  expect(el.innerHTML).toBe("Two");
  const number = make("10", NUMBER);
  rollNumber(number, "20");
  expect(number.innerHTML).toBe("20");
});

test("roll: a number that keeps its places reads no widths, one that grows does", async () => {
  const read: string[] = [];
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo);
    if (!element.closest("[data-text-stage]")) return style;
    read.push(element.textContent!);
    return style;
  });
  const el = make("48.12", NUMBER);
  rollNumber(el, "48.15", { motion: "step" });
  await wait(60);
  rollNumber(el, "49.02", { motion: "step" });
  expect(read).toEqual([]);
  rollNumber(el, "149.02", { motion: "step" });
  expect(read.length).toBeGreaterThan(0);
  const from = parseFloat(el.style.width);
  expect(from).toBeGreaterThan(20);
  await settled(el);
  expect(el.innerHTML).toBe("149.02");
  expect(el.getBoundingClientRect().width).toBeGreaterThan(from);
});

test.each([
  ["letter", "scale: 1"],
  ["word", "scale: 1"],
  ["letter", "scale: 1.5"],
] as const)("the parts stand where the text has them, kerning too (%s, %s)", async (by, more) => {
  const el = make(
    "AVATAR To. We Yo",
    `font: 40px/48px Helvetica, Arial, sans-serif; font-kerning: normal; display: inline-block; transform-origin: 0 0; ${more}`,
  );
  const next = "Tomorrow, AVA. To Ty";
  const placesOf = (text: string, starts: number[]): number[] => {
    const range = document.createRange();
    return starts.map((at) => {
      range.setStart(el.firstChild!, at);
      range.setEnd(el.firstChild!, at + 1);
      return text ? range.getBoundingClientRect().left : 0;
    });
  };
  const startsOf = (text: string): number[] => (by === "letter" ? [...text].map((_, i) => i) : [...text.matchAll(/(?<=^|\s)\S/g)].map((match) => match.index));
  const before = placesOf(el.textContent!, startsOf(el.textContent!));
  swapText(el, next, { animation: { by, from: {}, duration: 300 } });
  document.getAnimations().forEach((animation) => animation.cancel());
  const [out, come] = [...stageOf(el)!.children].map((layer) => [...layer.children].map((unit) => unit.getBoundingClientRect().left));
  const after = placesOf(next, startsOf(next));
  expect(out).toHaveLength(before.length);
  out!.forEach((x, i) => expect(Math.abs(x - before[i]!), `old ${i}`).toBeLessThan(0.1));
  come!.forEach((x, i) => expect(Math.abs(x - after[i]!), `new ${i}`).toBeLessThan(0.1));
});
