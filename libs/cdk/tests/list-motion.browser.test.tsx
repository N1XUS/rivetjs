// `@rivetjs/cdk/list-motion` in Chromium. The clock of the animations is moved by hand, so every moment that is measured is the same on
// a slow machine: rows that touch have to touch on the whole way, whatever is pressed or scrolled in between.
import { afterEach, describe, expect, it, vi } from "vitest";

import { attachListMotion, type ListMotionController } from "../list-motion/index.ts";

interface Item {
  id: string;
  h: number;
}
const items = (n: number, h = (i: number) => 40 + (i % 3) * 7): Item[] => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, h: h(i) }));

let undo: (() => void)[] = [];
afterEach(() => {
  for (const fn of undo.reverse()) fn();
  undo = [];
  vi.restoreAllMocks();
  scrollTo(0, 0);
});

interface Options {
  /** Height of the scroll box. */
  view?: number;
  /** Only the rows in the picture are in the page, and `around` more on both sides. */
  isVirtual?: boolean;
  isTable?: boolean;
  frame?: boolean;
  above?: number;
}

/** A list as an app would render it: rows by key, elements kept, a row that comes back is a new element. */
function mount(first: Item[], { view = 400, isVirtual, isTable, frame, above = 0 }: Options = {}) {
  const host = document.createElement("div");
  host.innerHTML = isTable
    ? `<div style="height:${above}px"></div><div class="card" style="border-radius:20px;overflow:clip;background:#ddd"><div class="view" style="overflow:auto;${view ? `height:${view}px` : ""}"><table style="border-spacing:0;width:100%"><thead><tr><th style="height:30px">Name</th><th>Sum</th></tr></thead><tbody></tbody></table></div><div class="foot" style="height:30px">Total</div></div>`
    : `<div style="height:${above}px"></div><div class="card"><div class="view" style="overflow:auto;position:relative;width:300px;${view ? `height:${view}px` : ""}"><div class="rows" style="position:relative"></div></div><div class="foot" style="height:30px">Total</div></div>`;
  document.body.append(host);
  const box = host.querySelector<HTMLElement>(".view")!;
  const rows = host.querySelector<HTMLElement>("tbody, .rows")!;
  const card = host.querySelector<HTMLElement>(".card")!;
  const motion = attachListMotion({ frame: frame ? card : null });
  undo.push(() => host.remove(), motion.destroy);
  const elements = new Map<string, HTMLElement>();
  let list = first;

  const make = (item: Item): HTMLElement => {
    const row = document.createElement(isTable ? "tr" : "div");
    row.dataset.key = item.id;
    row.id = `row-${item.id}`;
    row.innerHTML = isTable
      ? `<td style="padding:0;height:${item.h}px">${item.id}</td><td style="padding:0"><input name="${item.id}" value="x"></td>`
      : `<button>${item.id}</button>`;
    if (!isTable) row.style.cssText = `height:${item.h}px;box-sizing:border-box;`;
    return row;
  };
  const windowOf = (): { item: Item; y: number }[] => {
    let y = 0;
    const all = list.map((item) => ({ item, y: (y += item.h) - item.h }));
    rows.style.height = isVirtual ? `${y}px` : "";
    return isVirtual ? all.filter((row) => row.y + row.item.h > box.scrollTop - 80 && row.y < box.scrollTop + view + 80) : all;
  };
  const patch = (): void => {
    const next = windowOf();
    const wanted = new Set(next.map((row) => row.item.id));
    for (const [id, el] of elements) if (!wanted.has(id)) (el.remove(), elements.delete(id));
    let at = rows.firstElementChild;
    for (const { item, y } of next) {
      let el = elements.get(item.id);
      if (!el) elements.set(item.id, (el = make(item)));
      if (isVirtual) Object.assign(el.style, { position: "absolute", top: `${y}px`, width: "100%" });
      if (el === at) at = at.nextElementSibling;
      else rows.insertBefore(el, at);
    }
  };
  const orders = new WeakMap<Item[], { key: string }[]>();
  const orderOf = (of: Item[]) => {
    if (!orders.has(of))
      orders.set(
        of,
        of.map((item) => ({ key: item.id })),
      );
    return orders.get(of)!;
  };
  patch();
  if (isVirtual)
    box.addEventListener("scroll", () => {
      motion.before({ rows, from: orderOf(list), to: orderOf(list) });
      patch();
    });
  return {
    host,
    box,
    rows,
    card,
    motion,
    get list() {
      return list;
    },
    element: (id: string) => elements.get(id)!,
    /** A press: the change happens while an event is on its way. */
    async set(next: Item[], how: { isQuick?: boolean; isAsked?: boolean } = {}) {
      const change = (): void => {
        motion.before({ rows, ...how, from: orderOf(list), to: orderOf(next) });
        list = next;
        patch();
      };
      if (how.isAsked === false) change();
      else {
        host.addEventListener("click", change, { once: true });
        host.dispatchEvent(new MouseEvent("click"));
      }
      await Promise.resolve();
      hold();
    },
  };
}
type List = ReturnType<typeof mount>;

const frameOf = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const running = (): Animation[] => document.getAnimations();
/** Time stands still, until `at` moves it. */
const hold = (): void => running().forEach((animation) => animation.pause());
const at = (ms: number): void => running().forEach((animation) => (animation.currentTime = ms));
const step = (ms: number): void => running().forEach((animation) => (animation.currentTime = Number(animation.currentTime) + ms));

interface Piece {
  top: number;
  bottom: number;
  text: string;
}
/**
 * What the eye sees of the rows, from top to bottom. A place that opens or closes keeps its row in the middle, so a run of them can be read
 * from the row before it: every next edge is as far below the middle as the last one was above it.
 */
function pieces({ box, rows }: List): Piece[] {
  const rect = box.getBoundingClientRect();
  const top = Math.max(0, rect.top);
  const bottom = Math.min(innerHeight, rect.bottom);
  const inView = (piece: { top: number; bottom: number }): boolean => piece.bottom > top && piece.top < bottom;
  // A picture that only fades has no place.
  // The row in its box: the box itself may have the paddings of the list.
  const leaving = [...box.querySelectorAll<HTMLElement>("[data-list-leaving='']")].map(
    (copy) => [...copy.querySelectorAll<HTMLElement>("*")].find((el) => el.style.visibility === "visible") ?? copy,
  );
  const all = [...([...rows.children] as HTMLElement[]), ...leaving]
    .map((el) => {
      const rect = el.getBoundingClientRect();
      const opacity = Number(getComputedStyle(el.closest("[data-list-leaving]") ?? el).opacity);
      return { top: rect.top, bottom: rect.bottom, text: el.textContent!.trim(), isOpen: opacity > 0.9995, opacity };
    })
    .filter((piece) => piece.bottom > piece.top && inView(piece))
    .sort((a, b) => a.top + a.bottom - b.top - b.bottom);
  const edges = (run: typeof all, from: number): void => {
    let edge = from;
    for (const piece of run) {
      const next = piece.top + piece.bottom - edge;
      piece.top = Math.min(edge, next);
      piece.bottom = Math.max(edge, next);
      edge = next;
    }
  };
  for (let i = 0; i < all.length; i++) {
    if (all[i]!.isOpen) continue;
    let end = i;
    while (all[end] && !all[end]!.isOpen) end++;
    const run = all.slice(i, end);
    if (i) edges(run, all[i - 1]!.bottom);
    else if (all[end]) edges(run.reverse(), all[end]!.top);
    // Nothing else in the picture: how far the first one is open can be read from how pale it is.
    else edges(run, run[0]!.top + ((1 - run[0]!.opacity) * Math.min((run[0]!.bottom - run[0]!.top) / 1.7, 48)) / 2);
    i = end;
  }
  return all.filter((piece) => piece.bottom - piece.top > 0.02 && inView(piece));
}
/** The worst overlap and the worst gap between neighbours in the picture. */
function flaws(list: List): { overlap: number; gap: number } {
  const all = pieces(list);
  const worst = { overlap: 0, gap: 0 };
  all.forEach((piece, i) => {
    if (!i) return;
    const space = piece.top - all[i - 1]!.bottom;
    worst.overlap = Math.max(worst.overlap, -space);
    worst.gap = Math.max(worst.gap, space);
  });
  return worst;
}
const expectTight = (list: List, note = ""): void => {
  const { overlap, gap } = flaws(list);
  expect(
    Math.max(overlap, gap),
    `${note} overlap ${overlap.toFixed(1)}, gap ${gap.toFixed(1)}: ${pieces(list).map((p) => `${p.text} ${p.top.toFixed(0)}-${p.bottom.toFixed(0)}`)}`,
  ).toBeLessThan(1);
};
const MOMENTS = [0, 16, 50, 90, 140, 200, 280, 400];
const without = (list: Item[], ...ids: string[]): Item[] => list.filter((item) => !ids.includes(item.id));
const insert = (list: Item[], after: string, ...more: Item[]): Item[] => list.flatMap((item) => (item.id === after ? [item, ...more] : [item]));

describe.each([
  ["plain", {}],
  ["table", { isTable: true }],
  ["table in a card", { isTable: true, frame: true, view: 0 }],
  ["virtualized", { isVirtual: true }],
] as [string, Options][])("%s list", (_name, options) => {
  it("rows that close and open stay side by side at every moment", async () => {
    const list = mount(items(60), options);
    await list.set(without(list.list, "r2", "r3", "r5"));
    expect(running().length).toBeGreaterThan(0);
    for (const ms of MOMENTS) (at(ms), expectTight(list, `delete ${ms}`));
    list.motion.finish();
    await list.set(insert(list.list, "r1", { id: "a", h: 90 }, { id: "b", h: 30 }));
    for (const ms of MOMENTS) (at(ms), expectTight(list, `open ${ms}`));
  });

  it("a change half way goes on from where the rows are", async () => {
    const list = mount(items(60), options);
    const all = list.list;
    await list.set(without(all, "r2", "r3"));
    at(90);
    const seen = pieces(list).map((piece) => [piece.text, Math.round(piece.top), Math.round(piece.bottom)]);
    await list.set(all);
    expect(pieces(list).map((piece) => [piece.text, Math.round(piece.top), Math.round(piece.bottom)])).toEqual(seen);
    for (const ms of MOMENTS) (at(ms), expectTight(list, `back ${ms}`));
  });

  it("a scroll half way: rows that come into view move with their neighbours", async () => {
    const list = mount(items(200), options);
    await list.set(without(list.list, "r1", "r2", "r3", "r4"));
    for (let i = 0; i < 6; i++) {
      step(30);
      expectTight(list, `before scroll ${i}`);
      list.box.scrollTop += 35;
      await frameOf();
      await frameOf();
      hold();
      expectTight(list, `scroll ${i}`);
    }
    const many = Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, h: 44 }));
    list.motion.finish();
    await list.set(insert(list.list, "r8", ...many));
    for (const way of [60, 90, -40, 120, -200]) {
      step(35);
      list.box.scrollTop += way;
      await frameOf();
      await frameOf();
      hold();
      expectTight(list, `scroll ${way}`);
    }
  });

  it("random presses and scrolls never lay rows on each other, a sort included once it is over", async () => {
    for (const seed of [11, 77, 2024, 5]) {
      let state = seed;
      const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;
      const list = mount(items(120), options);
      let gone: Item[][] = [];
      let sorted = -Infinity;
      let time = 0;
      const log: string[] = [];
      for (let i = 0; i < 70; i++) {
        const pick = list.list[Math.floor(random() * Math.min(14, list.list.length))]!;
        const what = random();
        if (what < 0.1) {
          await list.set([...list.list].reverse());
          sorted = time;
          gone = [];
          log.push("sort");
        } else if (what < 0.4) {
          await list.set(insert(list.list, pick.id, { id: `x${i}`, h: 66 }));
          log.push(`open after ${pick.id}`);
        } else if (what < 0.6 && list.list.length > 30) {
          gone.push(list.list);
          await list.set(without(list.list, pick.id, list.list[3]!.id));
          log.push(`delete ${pick.id}`);
        } else if (what < 0.72 && gone.length) {
          await list.set(gone.pop()!);
          log.push("undo");
        } else {
          const way = Math.round((random() - 0.4) * 300);
          list.box.scrollTop += way;
          await frameOf();
          await frameOf();
          hold();
          log.push(`scroll ${way}`);
        }
        const wait = random() * 200;
        for (const part of [0, 0.5, 0.5]) {
          step(wait * part);
          time += wait * part;
          if (time - sorted > 600) expectTight(list, `seed ${seed} step ${i}: ${log.slice(-6)}`);
        }
      }
      list.motion.finish();
      expectTight(list, "end");
      expect(list.host.querySelectorAll("[data-list-leaving]").length).toBe(0);
      expect(list.host.innerHTML).not.toMatch(/translate|z-index|data-list/);
      list.motion.destroy();
      list.host.remove();
    }
  });
});

describe("what takes part", () => {
  const animated = (list: List): HTMLElement[] => ([...list.rows.children] as HTMLElement[]).filter((row) => row.getAnimations().length);

  it.each([
    ["a scroll box", { isTable: true, view: 400 }],
    ["the window", { isTable: true, view: 0 }],
    ["a scroll box half below the window", { isTable: true, view: 400, above: innerHeight - 180 }],
  ] as [string, Options][])("1,000 plain rows, cut by %s: nothing outside the picture is animated or measured", async (_name, options) => {
    const list = mount(
      items(1000, () => 44),
      options,
    );
    const bounds = (): { top: number; bottom: number } => {
      const rect = list.box.getBoundingClientRect();
      return { top: Math.max(0, rect.top), bottom: Math.min(innerHeight, rect.bottom) };
    };
    const inside = (): HTMLElement[] =>
      ([...list.rows.children] as HTMLElement[]).filter((row) => {
        const rect = row.getBoundingClientRect();
        return rect.bottom > bounds().top && rect.top < bounds().bottom;
      });
    const changes: [string, Item[]][] = [
      ["sort", [...list.list].reverse()],
      ["open", insert([...list.list].reverse(), "r998", { id: "a", h: 60 }, { id: "b", h: 60 })],
      ["delete", without(insert([...list.list].reverse(), "r998", { id: "a", h: 60 }, { id: "b", h: 60 }), "r998", "r996", "r500")],
    ];
    for (const [name, next] of changes) {
      const seen = new Set(inside());
      const read = vi.spyOn(Element.prototype, "getBoundingClientRect");
      await list.set(next);
      const reads = read.mock.contexts.filter((element) => (element as Element).parentElement === list.rows).length;
      read.mockRestore();
      const moving = animated(list);
      const styled = ([...list.rows.children] as HTMLElement[]).filter((row) => row.style.cssText);
      list.motion.finish();
      for (const row of inside()) seen.add(row);
      expect(moving.length, name).toBeGreaterThan(0);
      expect(moving.length, name).toBeLessThanOrEqual(seen.size);
      for (const row of moving) expect(seen.has(row), `${name}: ${row.textContent} is outside`).toBe(true);
      for (const row of styled) expect(moving.includes(row), `${name}: ${row.textContent} has styles`).toBe(true);
      expect(reads, name).toBeLessThan(120);
    }
  });

  it("a list below the window does not move at all", async () => {
    const list = mount(items(100), { above: innerHeight + 50, frame: true });
    await list.set([...list.list].reverse());
    expect(running()).toEqual([]);
    await list.set(without(list.list, "r98"));
    expect(running()).toEqual([]);
  });

  it("another list, the first rows, a drop and isDisabled: at once", async () => {
    const list = mount([]);
    await list.set(items(20));
    expect(running(), "first rows").toEqual([]);
    await list.set(items(20).map((item) => ({ ...item, id: `p2-${item.id}` })));
    expect(running(), "another page").toEqual([]);
    await list.set([...list.list].reverse(), { isQuick: true });
    expect(running(), "drop").toEqual([]);
    await list.set([]);
    expect(running().length, "all deleted").toBeGreaterThan(0);
  });

  it("live data does not keep a list in motion", async () => {
    const list = mount(items(20));
    const time = vi.spyOn(performance, "now");
    const moved: boolean[] = [];
    for (let second = 0; second < 5; second++) {
      time.mockReturnValue(1e8 + second * 1000);
      await list.set([...list.list].reverse(), { isAsked: false });
      moved.push(list.motion.isMoving);
      list.motion.finish();
    }
    expect(moved).toEqual([true, false, false, false, false]);
    await list.set([...list.list].reverse());
    expect(list.motion.isMoving, "a press still moves").toBe(true);
  });

  it("a row that comes by itself is marked for a moment, one somebody asked for is not", async () => {
    const list = mount(items(20));
    vi.spyOn(performance, "now").mockReturnValue(2e8);
    await list.set(insert(list.list, "r1", { id: "a", h: 40 }), { isAsked: false });
    expect(list.element("a").hasAttribute("data-list-new")).toBe(true);
    expect(list.element("r2").hasAttribute("data-list-new")).toBe(false);
    await list.set(insert(list.list, "r1", { id: "b", h: 40 }));
    expect(list.element("b").hasAttribute("data-list-new")).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 1600));
    expect(list.element("a").hasAttribute("data-list-new")).toBe(false);
  });

  it("reduced motion: nothing travels", async () => {
    const list = mount(items(20));
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    await list.set([...list.list].reverse());
    const frames = running().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes());
    expect(frames.length).toBeGreaterThan(0);
    for (const frame of frames) expect(frame).not.toHaveProperty("transform");
    expect(list.host.querySelector("[data-list-leaving]")).toBeNull();
  });
});

describe("rows that left", () => {
  it("are out of reach: inert, hidden, without ids, names and keys, and not in the list", async () => {
    const list = mount(items(20), { isTable: true });
    const form = document.createElement("form");
    list.host.before(form);
    form.append(list.host);
    undo.push(() => form.remove());
    await list.set(without(list.list, "r2"));
    const box = list.host.querySelector<HTMLElement>("[data-list-leaving]")!;
    expect(box.textContent).toBe("r2");
    const row = box.querySelector("tbody > tr:not([style*='display: none'])")!;
    expect(box.inert).toBe(true);
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.querySelector("[id], [name], [data-key]")).toBeNull();
    expect(new FormData(form).has("r2")).toBe(false);
    expect(list.rows.contains(box)).toBe(false);
    expect(list.rows.children.length).toBe(19);
    // Its columns are as wide as they were.
    expect(row.children[0]!.getBoundingClientRect().width).toBeCloseTo(list.element("r1").children[0]!.getBoundingClientRect().width, 0);
  });

  it("the card's lower edge and what stands on it follow the rows", async () => {
    for (const isTable of [false, true]) {
      const list = mount(
        items(5, () => 40),
        { view: 0, isTable, frame: true },
      );
      const foot = list.host.querySelector<HTMLElement>(".foot")!;
      list.card.style.background = "#ddd";
      if (isTable)
        list.host.insertAdjacentHTML("beforeend", "<style>td{background:#fff}tbody tr:last-child td:first-child{border-bottom-left-radius:8px}</style>");
      /** The colour of the rows lies under them, down to the last one, with its corners. */
      const expectPaper = (ms: number): void => {
        if (!isTable) return;
        const paper = list.box.querySelector<HTMLElement>(":scope > [data-list-ground] > div:only-child")!;
        expect(paper.getBoundingClientRect().bottom, `paper ${ms}`).toBeCloseTo(end(), 0);
        expect(getComputedStyle(paper).borderBottomLeftRadius).toBe("8px");
      };
      // The coloured slab that stands in for the card.
      const edge = (): number => ([...list.host.querySelectorAll(".card > [data-list-ground] > div > div")].at(-1) ?? list.card).getBoundingClientRect().bottom;
      const end = (): number => Math.max(...pieces(list).map((piece) => piece.bottom));
      const tall = list.card.offsetHeight;
      await list.set(without(list.list, "r1", "r3"));
      for (const ms of MOMENTS) {
        at(ms);
        expect(foot.getBoundingClientRect().top, `closing ${ms}`).toBeCloseTo(end(), 0);
        expect(edge(), `closing ${ms}`).toBeCloseTo(end() + 30, 0);
        expectPaper(ms);
      }
      at(0);
      expect(list.card.offsetHeight).toBeGreaterThanOrEqual(tall);
      at(60);
      await list.set(insert(list.list, "r2", { id: "x", h: 100 }));
      for (const ms of MOMENTS) {
        at(ms);
        expect(foot.getBoundingClientRect().top, `opening ${ms}`).toBeCloseTo(end(), 0);
        expect(edge(), `opening ${ms}`).toBeCloseTo(end() + 30, 0);
        expectPaper(ms);
      }
      list.motion.finish();
      expect(list.card.getAttribute("style") ?? "").not.toMatch(/padding|background: none|isolation/);
    }
  });

  it("only transform and opacity are animated: Safari draws anything else in the page's own thread", async () => {
    for (const isTable of [false, true]) {
      const list = mount(items(12), { view: 0, isTable, frame: true });
      const names = (): string[] => [
        ...new Set(running().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame)))),
      ];
      const expected = ["composite", "computedOffset", "easing", "offset", "opacity", "transform"];
      await list.set(without(list.list, "r2", "r3"));
      expect(names().sort(), "delete").toEqual(expected);
      at(80);
      await list.set(insert(list.list, "r1", { id: "a", h: 90 }));
      expect(names().sort(), "open, half way").toEqual(expected);
      list.motion.finish();
      await list.set([...list.list].reverse());
      expect(names().sort(), "sort").toEqual(expected);
      list.motion.finish();
    }
  });

  it.each([
    ["28 px", "height:28px;padding:4px 8px;line-height:20px"],
    ["44 px", "height:44px;padding:12px;line-height:20px"],
    ["120 px, two lines", "height:120px;padding:10px;font:22px/1.8 Georgia"],
    ["120 px, words in the middle", "height:120px;display:flex;align-items:center"],
    ["a thick border", "height:70px;padding:6px;border:9px solid red;line-height:40px"],
    ["words down to the edge", "height:40px;font-size:30px;line-height:40px"],
  ])("the words of a closing row are gone before those of a neighbour reach them: %s", async (_name, css) => {
    const list = mount(items(12), { view: 0 });
    for (const row of list.rows.children) (row as HTMLElement).style.cssText = `box-sizing:border-box;${css}`;
    for (const row of list.rows.children) row.innerHTML = `Row ${row.id}${css.includes("1.8") ? "<br>and more" : ""}`;
    const words = (el: Element): DOMRect => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    await list.set(without(list.list, "r2"));
    const box = list.host.querySelector<HTMLElement>("[data-list-leaving]")!;
    const row = box.querySelector("#row-r2, [style*=visibility]") ?? box;
    for (let ms = 0; ms < 400; ms += 8) {
      at(ms);
      const [mine, above, below] = [words(row), words(list.element("r1")), words(list.element("r3"))];
      if (Math.max(above.bottom - mine.top, mine.bottom - below.top) > 1) expect(Number(getComputedStyle(box).opacity), `at ${ms}`).toBeLessThan(0.12);
    }
  });

  it("rows above the picture come or go: what is seen stays where it is", async () => {
    const list = mount(
      items(100, () => 40),
      { isTable: true },
    );
    list.box.scrollTop = 1000;
    await frameOf();
    await frameOf();
    const before = pieces(list);
    await list.set(insert(list.list, "r2", { id: "a", h: 60 }, { id: "b", h: 60 }));
    expect(running()).toEqual([]);
    await frameOf();
    await frameOf();
    expect(pieces(list).map((piece) => [piece.text, Math.round(piece.top)])).toEqual(before.map((piece) => [piece.text, Math.round(piece.top)]));
  });
});

describe("sort", () => {
  it("rising rows start one after the other, on top; the last lands within half a second", async () => {
    const list = mount(
      items(8, () => 40),
      { view: 0 },
    );
    await list.set([...list.list].reverse());
    for (const picture of document.querySelectorAll<HTMLElement>("[data-list-leaving]")) expect(picture.style.zIndex, "below the rows").toBe("-1");
    const top = ([...list.rows.children] as HTMLElement[]).filter((row) => row.style.zIndex === "2");
    expect(top.length).toBeGreaterThan(2);
    // Waiting is the first part of the way, not a `delay`: Safari would not begin while the page's script is busy.
    const delays = top.map((row) => {
      const effect = row.getAnimations()[0]!.effect as KeyframeEffect;
      expect(effect.getTiming().delay).toBe(0);
      const [first, second] = effect.getKeyframes();
      return first!.transform === second!.transform && first!.opacity === second!.opacity
        ? Math.round(second!.computedOffset * Number(effect.getTiming().duration))
        : 0;
    });
    expect(delays.slice(0, 3)).toEqual([0, 34, 68]);
    expect(Math.max(...delays)).toBeLessThanOrEqual(150);
    at(500);
    for (const row of list.rows.children)
      expect(Math.abs(row.getBoundingClientRect().top - (row as HTMLElement).offsetTop - list.rows.getBoundingClientRect().top)).toBeLessThan(2);
    expect(document.querySelectorAll("[data-list-leaving]").length).toBeGreaterThan(0);
    list.motion.finish();
    expect(document.querySelectorAll("[data-list-leaving]").length).toBe(0);
  });
});

export type { ListMotionController };
