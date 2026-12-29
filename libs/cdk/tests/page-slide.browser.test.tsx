// `pageSlide`: a row of page numbers with a fixed number of places. The mark glides, numbers slide to their new places, what has no place any
// more goes on and fades. Under very different styles of an app the first moment looks like before, the last one like after.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { effect, signal, type Signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { pageSlide, type PageSlide } from "../selection-mark/index.ts";

const ROW = "#stage ul";
const BUTTON = "#stage ul button";
const CSS_TEXT = `
#stage { width: 560px; font: 14px/20px sans-serif; color: black; }
${ROW} { display: flex; width: fit-content; margin: 0; padding: 0; gap: 4px; list-style: none; }
#stage li { display: inline-flex; }
${BUTTON} { position: relative; width: 36px; height: 36px; margin: 0; padding: 0; border: 0; border-radius: 18px; background: transparent; font: inherit; color: rgb(90, 90, 90); outline: none; }
${BUTTON}[data-active] { background: rgb(210, 220, 250); color: rgb(0, 40, 160); }
`;

interface Look {
  css?: string;
  dir?: "rtl";
  /** The mark cannot be drawn by us: the styles change it, the numbers still slide. */
  isMarkless?: boolean;
}
const LOOKS: Record<string, Look> = {
  "as it is": {},
  Georgia: { css: "#stage { font-family: Georgia, serif; }" },
  "24 bold, larger": { css: `${BUTTON} { font-size: 24px; font-weight: 700; width: 52px; height: 52px; border-radius: 26px; }` },
  "letters apart": { css: `${BUTTON} { letter-spacing: 0.2em; }` },
  "paddings and a frame around the row": { css: `${ROW} { padding: 14px 30px 6px 22px; border: 5px solid red; }` },
  "no gap": { css: `${ROW} { gap: 0; }` },
  "square with frames": {
    css: `${BUTTON} { border-radius: 0; border: 2px solid transparent; } ${BUTTON}[data-active] { background: none; border-color: rgba(0, 0, 200, 0.5); }`,
  },
  "every number painted": { css: `${BUTTON} { background: rgb(235, 235, 235); }` },
  "see-through over a colour": { css: `${ROW} { background: rgb(250, 230, 200); } ${BUTTON}[data-active] { background: rgba(0, 90, 255, 0.2); }` },
  "colours that fade": { css: `${BUTTON} { transition: all 0.2s; }` },
  "right to left": { dir: "rtl" },
  "zoom 1.25": { css: "#stage { zoom: 1.25; }" },
  scaled: { css: "#stage { transform: scale(1.13); transform-origin: 0 0; }" },
  "half a pixel": { css: "#stage { padding: 0.37px 0 0 0.41px; }" },
  "smaller while it is pressed": { css: `${BUTTON} { transform: scale(0.97); }` },
  "a gradient": { css: `${BUTTON}[data-active] { background: linear-gradient(90deg, orange, lightblue); }`, isMarkless: true },
  "only another colour of the words": { css: `${BUTTON}[data-active] { background: none; }`, isMarkless: true },
};
const TOTAL = 20;
/** Near an end, into the middle, one on, one back, far away and back. */
const WAYS: [from: number, to: number][] = [
  [1, 2],
  [4, 5],
  [6, 7],
  [7, 6],
  [6, 15],
  [15, 6],
  [17, 16],
  [1, 20],
];

const placesOf = (page: number): (number | string)[] => {
  if (page <= 4) return [1, 2, 3, 4, 5, "after", TOTAL];
  if (page >= TOTAL - 3) return [1, "before", TOTAL - 4, TOTAL - 3, TOTAL - 2, TOTAL - 1, TOTAL];
  return [1, "before", page - 1, page, page + 1, "after", TOTAL];
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const until = async (condition: () => unknown, ms = 2500) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const row = () => document.querySelector<HTMLElement>(ROW)!;
const items = () => [...row().children].filter((item) => !item.hasAttribute("data-selection-mark")) as HTMLElement[];
const button = (words: string) => items().find((item) => item.textContent === words)!.firstElementChild as HTMLElement;
const overlay = () => document.querySelector<HTMLElement>("#stage [data-selection-mark]");

type Box = [left: number, top: number, right: number, bottom: number];
const boxOf = (element: Element): Box => {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return [left, top, right, bottom];
};
/** The chosen button as it is at rest, also while it is pressed. */
const chosenBox = (isPressed: boolean): Box => {
  const box = boxOf(row().querySelector("[data-active]")!);
  const [x, y] = isPressed ? [((box[2] - box[0]) * (1 / 0.97 - 1)) / 2, ((box[3] - box[1]) * (1 / 0.97 - 1)) / 2] : [0, 0];
  return [box[0] - x, box[1] - y, box[2] + x, box[3] + y];
};
const markBox = (): Box => {
  const front = overlay()!.querySelector(":scope > div > div")!;
  const [ahead, back] = [boxOf(front), boxOf(front.firstElementChild!)];
  return [back[0], ahead[1], ahead[2], ahead[3]];
};
/** What is to be seen of the numbers and gaps, and where. */
const picture = (): Record<string, number[]> => {
  const all: Record<string, number[]> = {};
  for (const item of [...items(), ...(overlay()?.querySelectorAll<HTMLElement>(":scope > li") ?? [])]) {
    if (Number(getComputedStyle(item).opacity) < 0.05) continue;
    expect(all[item.textContent!], `${item.textContent} twice`).toBeUndefined();
    all[item.textContent!] = boxOf(item);
  }
  return all;
};
const near = (seen: readonly number[], wanted: readonly number[], what: string, within = 0.7) => {
  expect(seen.length, what).toBe(wanted.length);
  seen.forEach((value, i) => expect(Math.abs(value - wanted[i]!), `${what} ${i}: ${value} for ${wanted[i]}`).toBeLessThanOrEqual(within));
};
const same = (seen: Record<string, number[]>, wanted: Record<string, number[]>, what: string) => {
  expect(Object.keys(seen).sort(), what).toEqual(Object.keys(wanted).sort());
  for (const [key, box] of Object.entries(seen)) near(box, wanted[key]!, `${what}, ${key}`, 0.2);
};

let animate: Element["animate"];
let held: Animation[] = [];
/** Held from the start, so that no frame passes in between. */
const hold = () => {
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
    const animation = animate.apply(this, args);
    animation.playbackRate = 0;
    held.push(animation);
    return animation;
  };
};
const at = (ms: number) => {
  for (const animation of held)
    if (animation.playState !== "idle") animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
};
const letGo = async () => {
  Element.prototype.animate = animate;
  for (const animation of held) {
    if (animation.playState === "idle") continue;
    animation.playbackRate = 1;
    animation.finish();
  }
  held = [];
  await until(() => !overlay());
  for (const animation of document.getAnimations()) animation.finish();
  expect([row(), ...row().querySelectorAll("*")].filter((element) => element.hasAttribute("style")).map((element) => element.outerHTML)).toEqual([]);
};

let sheet: HTMLStyleElement;
let slide: PageSlide;
beforeEach(() => {
  animate = Element.prototype.animate;
  held = [];
  sheet = document.head.appendChild(document.createElement("style"));
});
afterEach(() => {
  Element.prototype.animate = animate;
  slide.end();
  cleanup();
  sheet.remove();
});

function show({ css = "", dir }: Look, start: number): Signal<number> {
  sheet.textContent = CSS_TEXT + css;
  const page = signal(start);
  slide = pageSlide({ list: () => document.querySelector<HTMLElement>(ROW), chosen: "[data-active]", gap: "[data-gap]" });
  const Row = () => {
    let was: number | undefined;
    effect(() => {
      const last = was;
      was = page();
      if (last === undefined || last === was) return;
      slide.note();
      const direction = Math.sign(was - last);
      queueMicrotask(() => slide.go(direction));
    });
    return (
      <div id="stage" dir={dir ?? "ltr"}>
        <ul>
          <li>
            <button>back</button>
          </li>
          <For each={() => placesOf(page())} by={(item: number | string) => item}>
            {(item: () => number | string) => (
              <li>
                <button id={`page-${item()}`} data-gap={typeof item() === "string" ? "" : undefined} data-active={item() === page() ? "true" : undefined}>
                  {item()}
                </button>
              </li>
            )}
          </For>
          <li>
            <button>on</button>
          </li>
        </ul>
      </div>
    );
  };
  render(() => <Row />);
  return page;
}

describe("first and last moment", () => {
  for (const [name, look] of Object.entries(LOOKS))
    it(name, async () => {
      const isPressed = name === "smaller while it is pressed";
      const page = show(look, 1);
      for (const [from, to] of WAYS) {
        const what = `${from} to ${to}`;
        page.set(from);
        await settle();
        await letGo();
        const before = picture();
        const mark = chosenBox(isPressed);
        hold();
        page.set(to);
        await settle();
        // A gradient near the end of the row: nothing slides, so there is nothing of ours.
        if (look.isMarkless && !overlay()) continue;
        at(0);
        same(picture(), before, `${what}, first`);
        if (look.isMarkless) expect(overlay()!.querySelector(":scope > div")).toBeNull();
        else {
          near(markBox(), mark, `${what}, first, mark`);
          expect(getComputedStyle(row().querySelector("[data-active]")!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
        }
        at(Infinity);
        const last = picture();
        const lastMark = look.isMarkless ? undefined : markBox();
        await letGo();
        same(last, picture(), `${what}, last`);
        if (lastMark) near(lastMark, chosenBox(isPressed), `${what}, last, mark`);
      }
    });
});

describe("on the way", () => {
  it("near an end the numbers stand still and the mark glides over them", async () => {
    const page = show({}, 1);
    const before = picture();
    hold();
    page.set(3);
    await settle();
    let left = chosenBox(false)[0] - 100;
    for (const ms of [0, 40, 80, 120, 200, 300]) {
      at(ms);
      same(picture(), before, `${ms} ms`);
      expect(markBox()[0]).toBeGreaterThanOrEqual(left);
      left = markBox()[0];
      near([markBox()[2] - markBox()[0]], [36], "width");
    }
    await letGo();
  });

  it("in the middle the mark and both ends stand still and the numbers slide one place", async () => {
    const page = show({}, 7);
    const still = ["back", "1", "before", "after", "20", "on"].map((words) => boxOf(button(words)));
    const mark = chosenBox(false);
    const eight = boxOf(button("8"))[0];
    hold();
    page.set(8);
    await settle();
    for (const ms of [0, 40, 90, 160, 260]) {
      at(ms);
      near(markBox(), mark, `${ms} ms, mark`);
      ["back", "1", "before", "after", "20", "on"].forEach((words, i) => near(boxOf(button(words)), still[i]!, `${ms} ms, ${words}`, 0.1));
      const now = boxOf(button("8"))[0];
      expect(now).toBeLessThanOrEqual(eight + 0.1);
      expect(now).toBeGreaterThanOrEqual(mark[0] - 0.1);
    }
    await letGo();
  });

  it("a gap that comes or goes does so in its place", async () => {
    const page = show({}, 4);
    const two = boxOf(button("2"));
    hold();
    page.set(5);
    await settle();
    for (const ms of [0, 60, 150]) {
      at(ms);
      near(boxOf(button("before")), two, `${ms} ms`, 0.1);
    }
    expect(Number(getComputedStyle(button("before").parentElement!).opacity)).toBeGreaterThan(0.1);
    await letGo();
  });

  it("far away: the old numbers leave against the direction, the new ones come from the other side", async () => {
    const page = show({}, 6);
    const six = boxOf(button("6"))[0];
    hold();
    page.set(15);
    await settle();
    at(50);
    const old = [...overlay()!.querySelectorAll<HTMLElement>(":scope > li")].find((item) => item.textContent === "6")!;
    expect(boxOf(old)[0]).toBeLessThan(six - 4);
    expect(boxOf(button("15"))[0]).toBeGreaterThan(six + 1);
    await letGo();
  });

  it("another page on the way: from the place it has, and what was fading goes on fading", async () => {
    const page = show({}, 6);
    await settle();
    page.set(7);
    await settle();
    // Held still, so a slow machine cannot make a step of it.
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 50;
    }
    const seven = boxOf(button("7"))[0];
    const ghosts = overlay()!.querySelectorAll(":scope > li").length;
    page.set(8);
    await settle();
    // The new way, at its first moment.
    for (const animation of document.getAnimations()) {
      if (animation.playState === "paused") continue;
      animation.pause();
      animation.currentTime = 0;
    }
    expect(Math.abs(boxOf(button("7"))[0] - seven)).toBeLessThan(2);
    expect(document.querySelectorAll("#stage [data-selection-mark]")).toHaveLength(1);
    expect(overlay()!.querySelectorAll(":scope > li").length).toBeGreaterThan(ghosts);
    for (const animation of document.getAnimations()) animation.play();
    await letGoFree();
    expect(chosenBox(false)).toEqual(boxOf(button("8")));
  });

  it("takes everything somebody presses quickly, the arrows never move", async () => {
    const page = show({}, 1);
    const [back, on] = [boxOf(button("back")), boxOf(button("on"))];
    for (const next of [2, 3, 4, 5, 6, 7, 8, 7, 6, 20, 1, 9, 10, 11]) {
      page.set(next);
      await wait(23);
      near(boxOf(button("back")), back, `back, ${next}`, 0.01);
      near(boxOf(button("on")), on, `on, ${next}`, 0.01);
      expect(items().map((item) => item.textContent)).toEqual(["back", ...placesOf(next).map(String), "on"]);
    }
    await letGoFree();
  });

  it("is nothing a reader, a selector or a form finds", async () => {
    const page = show({}, 6);
    page.set(12);
    await settle();
    const layer = overlay()!;
    expect(layer.inert).toBe(true);
    expect(layer.getAttribute("aria-hidden")).toBe("true");
    expect(layer.querySelectorAll("[id], [name], [role], [data-active]")).toHaveLength(0);
    await letGoFree();
  });

  it("measures only when somebody presses, and less on the way", async () => {
    const page = show({}, 6);
    const read = Element.prototype.getBoundingClientRect;
    let reads = 0;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      reads++;
      return read.call(this);
    };
    try {
      page.set(7);
      await settle();
      const first = reads;
      reads = 0;
      page.set(8);
      await settle();
      const second = reads;
      reads = 0;
      await wait(120);
      // Nine places twice and the mark; a press on the way knows the first half already.
      expect(first).toBeLessThan(50);
      expect(second).toBeLessThan(30);
      expect(reads).toBe(0);
    } finally {
      Element.prototype.getBoundingClientRect = read;
    }
    await letGoFree();
  });
});

/** Nothing was held: it ends by itself. */
async function letGoFree() {
  await until(() => !overlay());
  await until(() => !document.getAnimations().length);
  expect([row(), ...row().querySelectorAll("*")].filter((element) => element.hasAttribute("style"))).toEqual([]);
}
