// What stands next to a list on its page (`list-motion/follow.ts`): it goes with the edge of the card, and is where the layout has it at the end.
import { afterEach, describe, expect, it } from "vitest";

import { attachListMotion } from "../list-motion/index.ts";
import { attachWrapMotion } from "../list-motion/wrap.ts";

let undo: (() => void)[] = [];
afterEach(() => {
  for (const fn of undo.reverse()) fn();
  undo = [];
  scrollTo(0, 0);
});

const ROW = 60;
const rowOf = (key: string): string => `<div data-key="${key}" style="height:${ROW}px">${key}</div>`;
const listOf = (keys: string, look = "background:#fff;border:1px solid #888;border-radius:12px"): string =>
  `<section class="card" style="${look}"><div class="rows">${[...keys].map(rowOf).join("")}</div></section>`;
const box = (id: string, css = ""): string => `<div id="${id}" style="height:80px;background:#ddd;${css}">${id}</div>`;

function mount(html: string, attach: typeof attachListMotion | typeof attachWrapMotion = attachListMotion) {
  const host = document.body.appendChild(document.createElement("main"));
  host.style.cssText = "position:absolute;left:0;top:0;width:360px";
  host.innerHTML = html;
  const lists = [...host.querySelectorAll<HTMLElement>(".rows")].map((rows) => ({ rows, motion: attach() }));
  undo.push(() => host.remove(), ...lists.map(({ motion }) => motion.destroy));
  const el = (id: string): HTMLElement => host.querySelector<HTMLElement>(`#${id}`)!;
  return {
    host,
    lists,
    el,
    top: (id: string): number => el(id).getBoundingClientRect().top,
    /** One press that changes one or more of the lists; time stands still afterwards. */
    async press(...changes: ((rows: HTMLElement) => void)[]) {
      host.addEventListener(
        "click",
        () => {
          changes.forEach((_, i) => lists[i]!.motion.before({ rows: lists[i]!.rows }));
          changes.forEach((change, i) => change(lists[i]!.rows));
        },
        { once: true },
      );
      host.dispatchEvent(new MouseEvent("click"));
      await Promise.resolve();
      for (const animation of document.getAnimations()) (animation.pause(), (animation.currentTime ??= 0));
    },
  };
}
const out =
  (key: string) =>
  (rows: HTMLElement): void =>
    rows.querySelector(`[data-key="${key}"]`)!.remove();
const into =
  (key: string) =>
  (rows: HTMLElement): void =>
    rows.insertAdjacentHTML("beforeend", rowOf(key));
const at = (ms: number): void => {
  for (const animation of document.getAnimations()) animation.currentTime = Math.min(ms, (animation.effect!.getTiming().duration as number) - 0.001);
};
/** Places at 60 per second, and the one at rest. */
async function way(read: () => number): Promise<number[]> {
  const places: number[] = [];
  for (let ms = 0; ms <= 800; ms += 1000 / 60) (at(ms), places.push(read()));
  for (const animation of document.getAnimations()) animation.finish();
  await new Promise((resolve) => setTimeout(resolve, 60));
  places.push(read());
  return places;
}
const steps = (places: number[]): number[] => places.slice(1).map((place, i) => Math.abs(place - places[i]!));

/** Goes from one place to the other without a jump, and stays at the end. */
function expectGlide(places: number[], from: number, to: number): void {
  expect(places[0]!, "starts where it was").toBeCloseTo(from, 0);
  expect(places.at(-1)!, "ends where the layout has it").toBeCloseTo(to, 0);
  expect(Math.max(...steps(places)), places.map(Math.round).join(" ")).toBeLessThan(Math.abs(to - from) * 0.4);
}

describe.each([
  ["a card", listOf("abc")],
  ["a list without a card", listOf("abc", "")],
  ["a card in a coloured page as high as the window", `<div style="background:#eee;min-height:600px">${listOf("abc")}<!--below--></div>`],
])("below %s", (_, html) => {
  const page = html.includes("<!--below-->") ? html.replace("<!--below-->", box("next") + box("last")) : html + box("next") + box("last");

  it("a row that leaves", async () => {
    const { top, press } = mount(page);
    const [next, last] = [top("next"), top("last")];
    await press(out("a"));
    const gaps: number[] = [];
    const places = await way(() => (gaps.push(top("last") - top("next")), top("next")));
    expectGlide(places, next, next - ROW);
    expect(gaps.every((gap) => Math.abs(gap - (last - next)) < 0.5)).toBe(true);
  });

  it("a row that comes", async () => {
    const { top, press } = mount(page);
    const next = top("next");
    await press(into("d"));
    expectGlide(await way(() => top("next")), next, next + ROW);
  });

  it("turned round half way", async () => {
    const { top, press } = mount(page);
    const next = top("next");
    await press(out("b"));
    at(110);
    const middle = top("next");
    expect(middle).toBeLessThan(next - 5);
    await press(into("d"));
    const places = await way(() => top("next"));
    expect(places[0]!).toBeCloseTo(middle, 0);
    expect(places.at(-1)!).toBeCloseTo(next, 0);
    expect(Math.max(...steps(places))).toBeLessThan(ROW * 0.4);
  });
});

it("it stays right below the edge of the last row all the way", async () => {
  const { top, press, host } = mount(listOf("abc", "") + box("next"));
  await press(out("a"));
  await way(() => {
    const last = host.querySelector("[data-key=c]")!.getBoundingClientRect().bottom;
    expect(Math.abs(top("next") - last)).toBeLessThan(1);
    return 0;
  });
});

it("columns: only what stands below in the same column moves", async () => {
  const { top, press } = mount(
    `<div style="display:grid;grid-template-columns:1fr 1fr;align-items:start"><div>${listOf("abc")}${box("next")}</div><div>${box("side")}${box("side2")}</div></div>`,
  );
  const [next, side2] = [top("next"), top("side2")];
  await press(out("a"));
  const other: number[] = [];
  expectGlide(await way(() => (other.push(top("side2")), top("next"))), next, next - ROW);
  expect(other.every((place) => Math.abs(place - side2) < 0.01)).toBe(true);
});

it("a card in the middle of the page takes along what stands above it, too", async () => {
  const { top, press, host } = mount(`<div style="display:grid;align-content:center;height:500px">${box("title")}${listOf("abc")}${box("next")}</div>`);
  const [title, next] = [top("title"), top("next")];
  await press(out("a"));
  const titles: number[] = [];
  const places = await way(() => {
    titles.push(top("title"));
    expect(top("title") + 80, "nothing lies on the list").toBeLessThan(host.querySelector("[data-key=b]")!.getBoundingClientRect().top + 1);
    return top("next");
  });
  expectGlide(places, next, next - ROW / 2);
  expectGlide(titles, title, title + ROW / 2);
});

it("what is fixed, sticks or has a transform of its own stays right", async () => {
  const { host, el, top, press } = mount(
    listOf("abc") +
      `<div id="wrap">${box("next", "transform:rotate(2deg)")}${box("bar", "position:fixed;left:0;bottom:0;width:100px")}</div>` +
      box("stuck", "position:sticky;bottom:0"),
  );
  host.style.height = "2000px";
  const [next, bar] = [top("next"), top("bar")];
  await press(out("a"));
  const bars: number[] = [];
  expectGlide(await way(() => (bars.push(top("bar")), top("next"))), next, next - ROW);
  expect(bars.every((place) => Math.abs(place - bar) < 0.01)).toBe(true);
  expect(getComputedStyle(el("next")).transform).not.toBe("none");
  expect([el("next").getAttribute("style"), el("stuck").getAttribute("style")]).toEqual([
    "height:80px;background:#ddd;transform:rotate(2deg)",
    "height:80px;background:#ddd;position:sticky;bottom:0",
  ]);
});

it("two lists of one page that change at once: a row goes from the upper one to the lower one", async () => {
  const { top, press, host } = mount(listOf("abc") + box("between") + listOf("xy") + box("next"));
  const [between, next] = [top("between"), top("next")];
  const x = host.querySelector("[data-key=x]")!;
  const was = x.getBoundingClientRect().top;
  await press(out("a"), into("a"));
  const rows: number[] = [];
  const betweens: number[] = [];
  const places = await way(() => (rows.push(x.getBoundingClientRect().top), betweens.push(top("between")), top("next")));
  expectGlide(betweens, between, between - ROW);
  expectGlide(rows, was, was - ROW);
  expect(places.every((place) => Math.abs(place - next) < ROW * 0.4)).toBe(true);
  expect(places.at(-1)!).toBeCloseTo(next, 0);
});

it("tags: what stands below them goes along", async () => {
  const { top, press } = mount(listOf("abc", "") + box("next"), attachWrapMotion);
  const next = top("next");
  await press(out("a"));
  expectGlide(await way(() => top("next")), next, next - ROW);
});

it("a card at its largest height waits for its rows, and what stands below it waits with it", async () => {
  const { top, press, host } = mount(listOf("abcde", "background:#fff;max-height:200px;overflow:auto") + box("next"));
  const next = top("next");
  await press((rows) => ["a", "b", "c"].forEach((key) => out(key)(rows)));
  const places = await way(() => {
    const last = Math.min(next, host.querySelector("[data-key=e]")!.getBoundingClientRect().bottom);
    expect(top("next"), "not over the last row").toBeGreaterThan(last - 1);
    return top("next");
  });
  expectGlide(places, next, 2 * ROW);
});

it("the last row goes and a line that says so comes, with a key of its own; and back", async () => {
  const { top, press, host } = mount(listOf("a") + box("next"));
  const next = top("next");
  await press((rows) => (rows.innerHTML = '<div data-key="empty" style="height:30px">Nothing here</div>'));
  expect(host.querySelector("[data-list-leaving]")?.textContent).toBe("a");
  expectGlide(await way(() => top("next")), next, next - 30);
  await press((rows) => (rows.innerHTML = rowOf("b")));
  expectGlide(await way(() => top("next")), next - 30, next);
});

it("reads what is in view only, however long the page is", async () => {
  const { press, el } = mount(listOf("abc") + Array.from({ length: 300 }, (_, i) => box(`n${i}`)).join(""));
  await press(out("a"));
  const moving = new Set(document.getAnimations().map((animation) => (animation.effect as KeyframeEffect).target));
  expect(moving.has(el("n0"))).toBe(true);
  expect([...moving].filter((target) => /^n\d/.test(target!.id)).length).toBeLessThan(innerHeight / 80 + 3);
});
