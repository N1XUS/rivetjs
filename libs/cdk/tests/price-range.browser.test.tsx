// `@rivetjs/cdk/price-range` in Chromium: fingers on handles, between and beside them, typed prices, keys, the words, the picture that
// stays the same, forms, both directions.
import { afterEach, describe, expect, it } from "vitest";
import { attachPriceRange, graphPaths, priceShelf, type PriceRangeOptions, type PriceRangeValue } from "../price-range/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const WIDTH = 400;
const INSET = 14;
const VALUES = [900, 1200, 1250, 1800, 1800, 2400, 3100, 3300, 4100, 5200, 5400, 6900, 9900, 12500, 15100, 30000];

function mount(options: Partial<PriceRangeOptions> = {}, dir = "ltr", late: Partial<PriceRangeOptions> = {}, placed = "") {
  const given = { values: VALUES, min: 0, max: 20000, step: 500, value: [null, null] as PriceRangeValue, ...options };
  const paths = graphPaths(priceShelf(given), 0);
  const picture = `<path data-price-area d="${paths.area}"></path><path data-price-solid d=""></path><path data-price-line d="${paths.line}"></path>`;
  const svg = 'preserveAspectRatio="none" viewBox="0 0 1000 1000" style="display:block;position:absolute;inset:0;width:100%;height:100%"';
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<form><div data-price-range style="${placed}width:${WIDTH + 2 * INSET}px">
<input data-price-field="from" value="0"><input data-price-field="to" value="200+"><button type="button" data-price-clear>Any</button>
<div data-price-graph style="position:relative;height:180px;touch-action:pan-y;direction:ltr;${dir === "rtl" ? "transform:scaleX(-1)" : ""}">
<div data-price-plot style="position:absolute;inset:0 ${INSET}px 26px">
<svg data-price-base ${svg}>${picture}</svg><svg data-price-lit ${svg}>${picture}</svg>
<svg data-price-dots><path data-price-out></path><path data-price-in></path></svg></div>
<div data-price-fill style="position:absolute;inset:auto 0 0;height:20px"></div>
${["from", "to"].map((end) => `<div data-price-handle="${end}" style="position:absolute;bottom:0;left:${INSET - 22}px;width:44px;height:44px"><input data-price-input type="range" min="0" max="20000" step="1" value="${end === "from" ? 0 : 20000}"></div>`).join("")}
</div><button type="button" data-price-show></button><div role="status" data-price-status></div>
<input type="hidden" data-price-value="from"><input type="hidden" data-price-value="to"></div></form>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-price-range]")!;
  const seen: PriceRangeValue[] = [];
  const ends: PriceRangeValue[] = [];
  const settings: PriceRangeOptions = {
    currency: "EUR",
    locale: "en-US",
    isSilent: true,
    showText: (count) => `Show ${count}`,
    emptyText: "Nothing",
    valueText: (end, price) => price ?? `open ${end}`,
    onChange: (value) => seen.push(value),
    onChangeEnd: (value) => ends.push(value),
    ...given,
    ...late,
  };
  const range = attachPriceRange(root, settings);
  detach = () => range.destroy();
  const all = <T extends HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
  return {
    root,
    range,
    settings,
    seen,
    ends,
    graph: root.querySelector<HTMLElement>("[data-price-graph]")!,
    fields: all<HTMLInputElement>("[data-price-field]"),
    sliders: all<HTMLInputElement>("[data-price-handle] input"),
    handles: all("[data-price-handle]"),
    show: root.querySelector<HTMLElement>("[data-price-show]")!,
  };
}

let time = 0;
/** `at` in pixels of the scale, from its lower end, whatever the direction. */
const send = (graph: HTMLElement, type: string, at: number, { y = 100, wait = 16 } = {}) => {
  const box = graph.getBoundingClientRect();
  const isMirrored = graph.closest<HTMLElement>("[dir]")!.dir === "rtl";
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: isMirrored ? box.right - INSET - at : box.left + INSET + at,
    clientY: box.top + y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += wait) });
  (type === "pointerdown" ? graph : window).dispatchEvent(event);
};
/** What a finger has to travel before it counts as a drag; the handle starts from there without a jump. */
const SLOP = 6;
/** Moves what is under the finger from `from` to `end`. */
const drag = (graph: HTMLElement, from: number, end: number, { release = "pointerup" as string | false, rests = true } = {}) => {
  const to = end + Math.sign(end - from) * SLOP;
  send(graph, "pointerdown", from);
  for (let i = 1; i <= 10; i++) send(graph, "pointermove", from + ((to - from) * i) / 10);
  if (rests) for (let i = 0; i < 3; i++) send(graph, "pointermove", to, { wait: 50 });
  if (release) send(graph, release, to, { wait: 8 });
};
const settled = async (root: HTMLElement) => {
  await sleep(30);
  for (let i = 0; i < 90 && root.hasAttribute("data-active"); i++) await sleep(50);
};
const type = (field: HTMLInputElement, text: string) => {
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
};
const key = (element: HTMLElement, name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event;
};
const picture = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-price-base] path, [data-price-lit] path")].map((path) => path.getAttribute("d")).join("\n");

describe("dragging", () => {
  it("moves the handle that was taken, rests on a step, reports once at the end", async () => {
    const { root, range, seen, ends, graph, fields, show } = mount();
    drag(graph, 0, 83);
    expect(range.value).toEqual([4000, null]);
    expect(show.textContent).toBe("Show 8");
    await settled(root);
    expect(ends).toEqual([[4000, null]]);
    expect(seen.at(-1)).toEqual([4000, null]);
    expect(seen.length).toBeGreaterThan(3);
    expect(fields.map((field) => field.value)).toEqual(["40", "200+"]);
    expect(root.style.getPropertyValue("--price-from")).toBe("0.2");
  });

  it("the graph is the same picture for every range", async () => {
    const { root, range, graph } = mount();
    const before = picture(root);
    drag(graph, 0, 120);
    await settled(root);
    range.show([1500, 2500]);
    await settled(root);
    expect(range.value).toEqual([1500, 2500]);
    expect(picture(root)).toBe(before);
  });

  it("between the handles both move and keep their distance, up to the ends", async () => {
    const { root, range, graph } = mount({ value: [4000, 8000] });
    drag(graph, 120, 180);
    expect(range.value).toEqual([7000, 11000]);
    await settled(root);
    drag(graph, 180, 390);
    await settled(root);
    expect(range.value).toEqual([16000, null]);
  });

  it("a tap beside them sends the nearer one there", async () => {
    const { root, range, graph } = mount({ value: [4000, 8000] });
    send(graph, "pointerdown", 300);
    send(graph, "pointerup", 300);
    await settled(root);
    expect(range.value).toEqual([4000, 15000]);
    send(graph, "pointerdown", 20);
    send(graph, "pointerup", 20);
    await settled(root);
    expect(range.value).toEqual([1000, 15000]);
  });

  it("a handle stops one step before the other, and they stand side by side", async () => {
    const { root, range, graph, handles } = mount({ value: [4000, 8000] });
    drag(graph, 80, 300);
    await settled(root);
    expect(range.value).toEqual([7500, 8000]);
    drag(graph, 80, 81);
    const places = handles.map((handle) => handle.getBoundingClientRect().left);
    send(graph, "pointerdown", 160);
    for (let i = 1; i < 6; i++) send(graph, "pointermove", 160 - i * 2);
    const held = handles.map((handle) => handle.getBoundingClientRect().left);
    expect(held[1]! - held[0]!).toBeGreaterThanOrEqual(26.5);
    expect(places.length).toBe(2);
    send(graph, "pointerup", 150);
  });

  it("a finger that scrolls the page or is taken away changes nothing", async () => {
    const { root, range, ends, graph } = mount({ value: [4000, 8000] });
    send(graph, "pointerdown", 80, { y: 100 });
    for (let i = 1; i < 8; i++) send(graph, "pointermove", 80, { y: 100 - i * 8 });
    send(graph, "pointercancel", 80, { y: 30 });
    drag(graph, 80, 20, { release: "pointercancel" });
    await settled(root);
    expect(range.value).toEqual([4000, 8000]);
    expect(ends).toEqual([]);
  });

  it("from right to left the lower prices are on the right", async () => {
    const { root, range, graph, sliders } = mount({}, "rtl");
    drag(graph, 0, 100);
    await settled(root);
    expect(range.value).toEqual([5000, null]);
    key(sliders[0]!, "ArrowLeft");
    expect(range.value).toEqual([5500, null]);
  });
});

describe("typing", () => {
  it("holds exactly what was typed, after a pause", async () => {
    const { root, range, ends, fields } = mount();
    type(fields[0]!, "12");
    type(fields[0]!, "123");
    expect(range.value).toEqual([null, null]);
    await sleep(520);
    expect(range.value).toEqual([12300, null]);
    expect(ends).toEqual([[12300, null]]);
    fields[0]!.blur();
    await settled(root);
    expect(range.value).toEqual([12300, null]);
    expect(fields[0]!.value).toBe("123");
  });

  it("the other end opens when it is in the way", async () => {
    const { root, range, fields } = mount({ value: [4000, 8000] });
    type(fields[0]!, "95");
    key(fields[0]!, "Enter");
    expect(range.value).toEqual([9500, null]);
    type(fields[1]!, "30");
    fields[1]!.blur();
    await settled(root);
    expect(range.value).toEqual([null, 3000]);
    expect(fields.map((field) => field.value)).toEqual(["0", "30"]);
  });

  it("a price typed behind the 0 of an open end has no leading zero", () => {
    const { fields } = mount();
    type(fields[0]!, "035");
    expect(fields[0]!.value).toBe("35");
    type(fields[0]!, "0");
    expect(fields[0]!.value).toBe("0");
  });

  it("an empty field is no limit", async () => {
    const { range, fields } = mount({ value: [4000, 8000] });
    type(fields[1]!, "");
    await sleep(520);
    // Not while somebody is still about to type.
    expect(range.value).toEqual([4000, 8000]);
    fields[1]!.blur();
    expect(range.value).toEqual([4000, null]);
    expect(fields[1]!.value).toBe("200+");
  });

  it("Escape brings both ends back, a second one goes on to the page", async () => {
    const { root, range, fields } = mount({ value: [4000, 8000] });
    type(fields[0]!, "95");
    await sleep(520);
    expect(range.value).toEqual([9500, null]);
    let outside = 0;
    host!.addEventListener("keydown", () => outside++);
    expect(key(fields[0]!, "Escape").defaultPrevented).toBe(true);
    expect(range.value).toEqual([4000, 8000]);
    expect(outside).toBe(0);
    key(fields[0]!, "Escape");
    expect(outside).toBe(1);
    await settled(root);
    expect(fields.map((field) => field.value)).toEqual(["40", "80"]);
  });

  it("Enter does not send a form around it", () => {
    const { fields } = mount();
    let sent = 0;
    host!.querySelector("form")!.addEventListener("submit", (event) => (event.preventDefault(), sent++));
    type(fields[0]!, "20");
    expect(key(fields[0]!, "Enter").defaultPrevented).toBe(true);
    expect(sent).toBe(0);
  });

  it("a finger rests on a step again after a typed price", async () => {
    const { root, range, graph, fields } = mount();
    type(fields[0]!, "43");
    fields[0]!.blur();
    await settled(root);
    drag(graph, 86, 112);
    await settled(root);
    expect(range.value).toEqual([5500, null]);
  });
});

describe("keys and words", () => {
  it("arrows, pages and ends move a handle and are said in money", () => {
    const { range, sliders } = mount({ value: [4000, 8000] });
    key(sliders[0]!, "ArrowRight");
    expect(range.value).toEqual([4500, 8000]);
    key(sliders[1]!, "PageDown");
    expect(range.value).toEqual([4500, 6000]);
    expect(sliders[1]!.getAttribute("aria-valuetext")).toBe("€60");
    key(sliders[1]!, "End");
    expect(range.value).toEqual([4500, null]);
    expect(sliders[1]!.getAttribute("aria-valuetext")).toBe("open to");
    key(sliders[0]!, "End");
    expect(range.value).toEqual([19500, null]);
  });

  it("an empty range says so, and `nearest` opens it", async () => {
    const { root, range, show } = mount({ value: [10000, 12000] });
    range.refresh();
    expect(root.hasAttribute("data-empty")).toBe(true);
    await sleep(600);
    expect(show.textContent).toBe("Nothing");
    range.nearest();
    expect(range.count).toBeGreaterThan(0);
    expect(root.hasAttribute("data-empty")).toBe(false);
    await settled(root);
  });

  it("fills the form, and nothing for an open end", () => {
    const { root, range } = mount({ value: [4000, 8000] });
    const hidden = () => [...root.querySelectorAll<HTMLInputElement>("[data-price-value]")].map((input) => input.value);
    range.refresh();
    expect(hidden()).toEqual(["4000", "8000"]);
    range.clear();
    expect(hidden()).toEqual(["", ""]);
    expect(root.hasAttribute("data-full")).toBe(true);
  });

  it("the fields run with the handles and never show the end first", async () => {
    const { root, range, fields } = mount({ value: [4000, 8000] });
    range.refresh();
    range.clear();
    expect(fields.map((field) => field.value)).toEqual(["40", "80"]);
    await settled(root);
    expect(fields.map((field) => field.value)).toEqual(["0", "200+"]);
  });

  it("a field entered while its number runs shows where it goes, and a price typed there holds", async () => {
    const { fields, range } = mount({ value: [null, 2000] });
    const [from, to] = fields as [HTMLInputElement, HTMLInputElement];
    const enterRunning = async () => {
      from.focus();
      from.select();
      document.execCommand("insertText", false, "101");
      from.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await expect.poll(() => to.value).not.toBe("20");
      expect(to.value).not.toBe("200+");
      to.focus();
      expect(to.value).toBe("200+");
    };
    await enterRunning();
    to.blur();
    expect(range.value).toEqual([10100, null]);
    range.show([null, 2000]);
    await expect.poll(() => to.value).toBe("20");
    await sleep(900);
    await enterRunning();
    document.execCommand("insertText", false, "110");
    expect(to.value).toBe("110");
    to.blur();
    expect(range.value).toEqual([10100, 11000]);
  });

  it("a range from outside waits while a finger holds a handle", () => {
    const { range, graph } = mount();
    drag(graph, 0, 100, { release: false });
    range.show([1000, 2000]);
    expect(range.value).toEqual([5000, null]);
    send(graph, "pointerup", 100);
  });
});

describe("in Safari", () => {
  it("plays the handles and the cut of the colour on one thread, so the colour ends at the handle", () => {
    const { range, handles, root } = mount();
    range.show([5000, 9000]);
    // An easing that does nothing but keeps transforms from running ahead of a clip-path: see `isTogether`.
    for (const element of [...handles, root.querySelector("[data-price-lit]")!])
      expect(element.getAnimations()[0]!.effect!.getTiming().easing).toContain("linear(");
  });
});

describe("forms", () => {
  it("hills become bars and dots; blue dots are the number on the button", async () => {
    const { root, range, settings } = mount({ value: [1500, 5000] });
    settings.form = "bars";
    range.refresh();
    await sleep(1200);
    expect(root.querySelector("[data-price-line]")!.getAttribute("d")).toBe("");
    settings.form = "dots";
    range.refresh();
    await sleep(1400);
    expect(root.hasAttribute("data-pieces")).toBe(true);
    const dots = (name: string) => root.querySelector(`[data-price-${name}]`)!.getAttribute("d")!.match(/M/g)?.length ?? 0;
    expect(dots("in")).toBe(range.count);
    expect(dots("in") + dots("out")).toBe(VALUES.length);
    range.show([null, 2000]);
    await settled(root);
    expect(dots("in")).toBe(range.count);
    settings.form = "hills";
    range.refresh();
    await sleep(1600);
    expect(root.hasAttribute("data-pieces")).toBe(false);
    expect(root.querySelector("[data-price-line]")!.getAttribute("d")).not.toBe("");
    expect(dots("in") + dots("out")).toBe(0);
  });
});

describe("an app that was faster than the code", () => {
  const PLACED = "--price-from:0;--price-to:1;";
  it("moves the handles from where the page shows them", async () => {
    const { root, range } = mount({}, "ltr", { value: [2000, 10000] }, PLACED);
    expect(range.value).toEqual([null, null]);
    range.show([2000, 10000]);
    await sleep(900);
    expect(range.value).toEqual([2000, 10000]);
    expect(root.style.getPropertyValue("--price-from")).toBe("0.1");
  });

  it("draws the products there are now, and nothing when they are the same", () => {
    const line = (root: HTMLElement) => root.querySelector("[data-price-lit] [data-price-line]")!.getAttribute("d");
    const same = mount();
    const before = line(same.root);
    expect(before).toBe(graphPaths(priceShelf({ values: VALUES, min: 0, max: 20000, step: 500 }), 0).line);
    same.range.destroy();
    host!.remove();
    const other = mount({}, "ltr", { values: [500, 600, 700] }, PLACED);
    expect(other.range.count).toBe(3);
    return sleep(700).then(() => expect(line(other.root)).not.toBe(before));
  });

  it("works without the graph: typed, open, nearest", async () => {
    const { root, range, settings, fields, show, seen } = mount({ value: [2000, 6000] });
    range.destroy();
    root.querySelector("[data-price-graph]")!.remove();
    const plain = attachPriceRange(root, settings);
    detach = () => plain.destroy();
    fields[1]!.focus();
    fields[1]!.value = "30";
    fields[1]!.dispatchEvent(new InputEvent("input", { bubbles: true }));
    fields[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(seen.at(-1)).toEqual([2000, 3000]);
    expect(show.textContent).toBe("Show 1");
    fields[1]!.blur();
    plain.clear();
    await sleep(700);
    expect(fields.map((field) => field.value)).toEqual(["0", "200+"]);
    expect(root.hasAttribute("data-full")).toBe(true);
    plain.show([4200, 5000]);
    await sleep(600);
    plain.nearest();
    await sleep(600);
    expect(plain.count).toBe(1);
  });

  it("finds the parts that come later", async () => {
    const { root, range, fields, show } = mount({ value: [2000, 6000] });
    const all = [fields[0]!, show, root.querySelector<HTMLElement>("[data-price-clear]")!, ...root.querySelectorAll<HTMLElement>("[data-price-value]")];
    const copies = all.map((element) => element.cloneNode(true) as HTMLElement);
    for (const element of all) element.remove();
    range.show([2500, 6000]);
    root.append(...copies);
    range.show([3000, 6000]);
    await sleep(700);
    const [from, counted, clear, first] = copies as [HTMLInputElement, HTMLElement, HTMLElement, HTMLInputElement];
    expect(from.value).toBe("30");
    expect(counted.textContent).toBe("Show 5");
    expect(clear.inert).toBe(false);
    expect(first.value).toBe("3000");
    from.focus();
    from.value = "50";
    from.dispatchEvent(new InputEvent("input", { bubbles: true }));
    from.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(range.value).toEqual([5000, 6000]);
  });

  it("says what is held and how many there are, once each", async () => {
    const held: unknown[] = [];
    const counts: number[] = [];
    const { graph, range } = mount({ value: [2000, 6000], onHold: (ends) => held.push(ends), onCountChange: (count) => counts.push(count) });
    drag(graph, 40, 80);
    expect(held).toEqual(["from", null]);
    expect(new Set(counts).size).toBe(counts.length);
    expect(counts.at(-1)).toBe(range.count);
    const { length } = counts;
    range.refresh();
    expect(counts.length).toBe(length);
  });

  it("a key an app has refused moves nothing", () => {
    const { sliders, range } = mount({ value: [2000, 6000] });
    sliders[0]!.addEventListener("keydown", (event) => event.preventDefault());
    sliders[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    expect(range.value).toEqual([2000, 6000]);
  });
});
