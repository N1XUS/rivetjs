// `@rivetjs/cdk/sensor-tile` in Chromium: one moment for all tiles, scroll or read, keys, marks, an alarm that comes and goes.
import { afterEach, describe, expect, it } from "vitest";
import { attachSensorTile, createSensorTime, type SensorTileController, type SensorTileOptions } from "../sensor-tile/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  for (const run of detach) run();
  detach = [];
  host?.remove();
});

const TILE = `<div data-sensor-tile><div data-sensor-plot><svg data-sensor-line></svg><span data-sensor-window><span></span></span><span data-sensor-dot></span></div><span data-sensor-pool><span data-sensor-water style="transform:translateY(100%)"><i data-sensor-wave></i></span></span><span data-sensor-name>N</span><span data-sensor-value data-sensor-value-text>now</span><span data-sensor-note data-sensor-note-text>rest</span><button data-sensor-action></button><input data-sensor-input type="range" min="0" max="48" value="48"></div>`;
const MARKS = TILE.replace(/<svg.*?<\/span><\/span>/, `<span data-sensor-marks>${"<i></i>".repeat(48)}</span>`);

/** Two tiles of 218 px: 200 px of time in each. */
function mount(options: Partial<SensorTileOptions>[] = [{}, {}], html = [TILE, TILE]) {
  host = document.createElement("div");
  host.innerHTML = `<style>
    [data-sensor-group]{position:relative;display:grid;grid-template-columns:218px 218px;gap:8px}
    [data-sensor-tile]{position:relative;overflow:hidden;height:204px;touch-action:pan-y}
    [data-sensor-plot]{position:absolute;left:0;right:18px;bottom:32px;height:100px}
    [data-sensor-window],[data-sensor-window]>*,[data-sensor-line]{position:absolute;inset:0;overflow:hidden}
    [data-sensor-dot]{position:absolute;inset:0}
    [data-sensor-value],[data-sensor-note]{position:absolute;left:0;top:0}
    [data-sensor-pool]{position:absolute;inset:0;overflow:hidden}
    [data-sensor-water]{position:absolute;inset:50% 0 0}
    [data-raised]{grid-column:1/-1;order:-1}
    [data-sensor-group]:has([data-raised]) [data-sensor-tile]:not([data-raised]){grid-column:1/-1;height:60px}
  </style><div data-sensor-group>${html.join("")}</div>`;
  document.body.append(host);
  const time = createSensorTime();
  const roots = [...host.querySelectorAll<HTMLElement>("[data-sensor-tile]")];
  const settings = roots.map((_, i): SensorTileOptions => ({
    time,
    y: (share) => 1 - share,
    words: (share) => ({
      value: `v${Math.round(share * 100)}`,
      note: "then",
      level: share < 0.5 ? "warning" : undefined,
      text: `at ${Math.round(share * 100)}`,
    }),
    rest: () => ({ value: "now", note: "rest", noteLevel: "danger", text: "now" }),
    ...options[i],
  }));
  const tiles: SensorTileController[] = roots.map((root, i) => attachSensorTile(root, settings[i]!));
  detach.push(() => tiles.forEach((tile) => tile.destroy()));
  detach.push(() => time.destroy());
  const text = (i: number, name = "value") => roots[i]!.querySelector(`[data-sensor-${name}]`)!.textContent;
  return { roots, tiles, settings, time, text };
}
const send = (target: EventTarget, type: string, x: number, y = 100, init: PointerEventInit = {}) => {
  const box = host!.querySelector("[data-sensor-tile]")!.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: box.left + x,
      clientY: box.top + y,
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pointerType: "touch",
      ...init,
    }),
  );
};

describe("sensor tile", () => {
  it("a sideways drag takes all tiles of the group to the moment under the finger, and lets go", async () => {
    const seen: (number | null)[] = [];
    const { roots, text } = mount([{ onScrub: (share) => seen.push(share) }, {}]);
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    expect([text(0), text(1)]).toEqual(["v50", "v50"]);
    send(window, "pointermove", 60);
    expect([text(0), text(1), text(1, "note")]).toEqual(["v30", "v30", "then"]);
    expect(roots[0]!.dataset.level).toBe("warning");
    expect(roots[1]!.hasAttribute("data-reading")).toBe(true);
    // The dot stands under the finger, the bright copy of the line ends there.
    const origin = roots[0]!.getBoundingClientRect().left;
    expect(roots[0]!.querySelector("[data-sensor-dot]")!.getBoundingClientRect().left - origin).toBeCloseTo(60, 0);
    expect(roots[0]!.querySelector("[data-sensor-window]")!.getBoundingClientRect().right - origin).toBeCloseTo(60, 0);
    expect(roots[0]!.querySelector("[data-sensor-window] svg")!.getBoundingClientRect().left - origin).toBeCloseTo(0, 0);
    send(window, "pointerup", 60);
    await sleep(50);
    expect(roots[0]!.hasAttribute("data-held")).toBe(false);
    await sleep(1300);
    expect([text(0), text(1), text(1, "note")]).toEqual(["now", "now", "rest"]);
    expect(roots[0]!.hasAttribute("data-reading")).toBe(false);
    expect(roots[0]!.querySelector("[data-sensor-window] svg")).toBe(null);
    expect(seen.at(-1)).toBe(null);
    expect(seen[0]).toBeCloseTo(0.5, 2);
  });

  it("a tile that joins while another one is read says what it was then", () => {
    const { time, roots, tiles, settings, text } = mount();
    tiles[1]!.destroy();
    time.read(0.3);
    expect([text(0), text(1)]).toEqual(["v30", "now"]);
    const late = attachSensorTile(roots[1]!, settings[1]!);
    expect([text(1), text(1, "note")]).toEqual(["v30", "then"]);
    expect(roots[1]!.hasAttribute("data-reading")).toBe(true);
    late.destroy();
  });

  it("under a finger the words change in place: no node is made", () => {
    const { roots } = mount();
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 130);
    const nodes: Node[] = [];
    const watch = new MutationObserver((list) => nodes.push(...list.flatMap(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes])));
    watch.observe(host!, { childList: true, subtree: true });
    for (let x = 125; x > 60; x -= 5) send(window, "pointermove", x);
    nodes.push(...watch.takeRecords().flatMap(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes]));
    watch.disconnect();
    send(window, "pointerup", 60);
    expect(nodes).toEqual([]);
  });

  it("up and down is left to the page", () => {
    const { roots, text } = mount();
    send(roots[0]!, "pointerdown", 100, 100);
    send(window, "pointermove", 102, 130);
    send(window, "pointermove", 40, 140);
    expect(text(0)).toBe("now");
  });

  it("keys read in half hours, Escape and leaving go back", async () => {
    const { roots, tiles, text } = mount();
    const input = roots[1]!.querySelector("input")!;
    input.value = "12";
    tiles[1]!.input();
    expect([text(0), text(1)]).toEqual(["v25", "v25"]);
    expect(input.getAttribute("aria-valuetext")).toBe("at 25");
    // Nobody takes it away while it is read.
    await sleep(300);
    expect(text(1)).toBe("v25");
    tiles[1]!.key(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    await sleep(1300);
    expect(text(1)).toBe("now");
    expect(input.value).toBe("48");
  });

  it("marks stretch near the finger, later ones are pale", async () => {
    const { roots } = mount([{ y: undefined, marks: Array<number>(48).fill(20) }, {}], [MARKS, TILE]);
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    const marks = [...roots[0]!.querySelectorAll<HTMLElement>("[data-sensor-marks] > i")];
    expect(marks.filter((mark) => mark.hasAttribute("data-ahead"))).toHaveLength(24);
    expect(Number(marks[24]!.style.scale.split(" ")[1])).toBeGreaterThan(1.2);
    expect(marks[2]!.style.scale).toBe("1");
    send(window, "pointerup", 100);
    await sleep(50);
    expect(marks.some((mark) => mark.style.scale)).toBe(false);
  });

  it("an alarm brings its tile forward, the others become rows, and all of it goes back", async () => {
    const { roots, tiles, settings, text } = mount();
    const group = roots[0]!.parentElement!;
    const height = group.offsetHeight;
    Object.assign(settings[1]!, { isRaised: true, isFlooded: true, rest: () => ({ value: "Water!", note: "since 15:10", text: "wet" }) });
    tiles[1]!.refresh();
    expect(roots[1]!.hasAttribute("data-raised")).toBe(true);
    expect(roots[1]!.style.clipPath).not.toBe("");
    expect(roots[1]!.querySelector("input")!.disabled).toBe(true);
    // The floor the water comes from is the one that is seen, and the drawing fades at the size it had.
    const floor = roots[1]!.querySelector("[data-sensor-pool]")!.getBoundingClientRect().bottom;
    expect(floor).toBeCloseTo(group.getBoundingClientRect().top + 204, 0);
    expect(roots[1]!.querySelector<HTMLElement>("[data-sensor-plot]")!.offsetWidth).toBe(200);
    await sleep(1800);
    expect(text(1)).toBe("Water!");
    expect(roots[1]!.style.clipPath).toBe("");
    expect(roots[1]!.offsetTop).toBeLessThan(roots[0]!.offsetTop);
    expect(group.offsetHeight).toBeGreaterThanOrEqual(height);
    expect(new DOMMatrix(getComputedStyle(roots[1]!.querySelector("[data-sensor-water]")!).transform).f).toBeCloseTo(0, 0);
    // Rows cannot be read.
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    expect(text(0)).toBe("now");
    send(window, "pointerup", 100);
    Object.assign(settings[1]!, { isRaised: false, isFlooded: false, rest: () => ({ value: "now", note: "rest", text: "now" }) });
    tiles[1]!.refresh();
    expect(roots[1]!.hasAttribute("data-lowering")).toBe(true);
    await sleep(1800);
    expect(roots[1]!.hasAttribute("data-lowering")).toBe(false);
    expect(roots[1]!.hasAttribute("data-raised")).toBe(false);
    expect(roots[1]!.querySelector("input")!.disabled).toBe(false);
    expect(group.style.minHeight).toBe("");
    expect(roots[0]!.offsetTop).toBe(roots[1]!.offsetTop);
  });

  it("the copy of the line has no id of the page twice", () => {
    const { roots } = mount(
      [{}, {}],
      [
        TILE.replace(
          "<svg data-sensor-line></svg>",
          `<svg data-sensor-line><defs><linearGradient id="ink"></linearGradient></defs><path stroke="url(#ink)"></path></svg>`,
        ),
        TILE,
      ],
    );
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    const copy = roots[0]!.querySelector("[data-sensor-window] svg")!;
    expect(document.querySelectorAll("#ink").length).toBe(1);
    expect(copy.querySelector("path")!.getAttribute("stroke")).toBe(`url(#${copy.querySelector("linearGradient")!.id})`);
    send(window, "pointerup", 100);
  });

  it("words of the app are left alone, and are told what the tile says; missing pieces are no matter", async () => {
    const views: [string, number | null][] = [];
    const { roots, time } = mount(
      [{ onView: ({ value, share }) => views.push([value, share]) }, {}],
      [TILE, `<div data-sensor-tile><b data-sensor-extra>!</b></div>`],
    );
    const value = roots[0]!.querySelector<HTMLElement>("[data-sensor-value]")!;
    value.removeAttribute("data-sensor-value-text");
    value.innerHTML = `<b>mine</b> <span data-sensor-value-text>now</span>`;
    // The second one has no plot: all of it is the time.
    send(roots[1]!, "pointerdown", 326);
    send(window, "pointermove", 306);
    await sleep(30);
    expect(time.isReading).toBe(true);
    const [said, share] = views.at(-1)!;
    expect(share).toBeCloseTo(time.share, 5);
    expect(value.innerHTML).toBe(`<b>mine</b> <span data-sensor-value-text="">${said}</span>`);
    send(window, "pointerup", 306);
    await sleep(900);
    expect(views.at(-1)).toEqual(["now", null]);
    expect(value.textContent).toBe("mine now");
  });
});

describe("sensor tile, one thing in the middle of another", () => {
  const WET = { isRaised: true, isFlooded: true, rest: () => ({ value: "Water!", note: "since 15:10", text: "wet" }) };
  const DRY = { isRaised: false, isFlooded: false, rest: () => ({ value: "now", note: "rest", text: "now" }) };

  it("an alarm on the tile that is read lets go of the finger, and its words stay", async () => {
    const seen: (number | null)[] = [];
    const { roots, tiles, settings, time, text } = mount([{ onScrub: (share) => seen.push(share) }, {}]);
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    Object.assign(settings[0]!, WET);
    tiles[0]!.refresh();
    // The finger is still on the page and says nothing any more.
    send(window, "pointermove", 40);
    expect(roots[0]!.hasAttribute("data-held")).toBe(true);
    await sleep(1300);
    expect(time.isReading).toBe(false);
    expect([text(0), text(0, "note"), text(1)]).toEqual(["Water!", "since 15:10", "now"]);
    expect(roots[0]!.hasAttribute("data-reading")).toBe(false);
    expect(seen.at(-1)).toBe(null);
    send(window, "pointerup", 40);
  });

  it("new data under a finger: the bright line is the new one, the moment stays", () => {
    const { roots, tiles, settings, text } = mount();
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    roots[0]!.querySelector("[data-sensor-line]")!.setAttribute("class", "new");
    settings[0]!.words = (share) => ({ value: `w${Math.round(share * 100)}`, note: "then", text: "" });
    tiles[0]!.refresh();
    expect(roots[0]!.querySelectorAll("[data-sensor-window] svg.new")).toHaveLength(1);
    expect(text(0)).toBe("v50");
    send(window, "pointermove", 80);
    expect(text(0)).toBe("w40");
    send(window, "pointerup", 80);
  });

  it("an alarm that is over while its tile still comes forward leaves nothing behind", async () => {
    const { roots, tiles, settings, text } = mount();
    const group = roots[0]!.parentElement!;
    Object.assign(settings[1]!, WET);
    tiles[1]!.refresh();
    await sleep(120);
    Object.assign(settings[1]!, DRY);
    tiles[1]!.refresh();
    expect([roots[1]!.hasAttribute("data-raised"), roots[1]!.hasAttribute("data-lowering")]).toEqual([false, true]);
    await sleep(2400);
    expect(roots[1]!.hasAttribute("data-lowering")).toBe(false);
    expect(text(1)).toBe("now");
    expect(group.style.minHeight).toBe("");
    expect(roots[1]!.style.clipPath).toBe("");
    expect(roots[1]!.querySelector<HTMLElement>("[data-sensor-water]")!.style.transform).toBe("translateY(103%)");
  });

  it("a tile that is taken away under a finger leaves the time to the others", async () => {
    const { roots, tiles, time, text } = mount();
    send(roots[0]!, "pointerdown", 150);
    send(window, "pointermove", 100);
    tiles[0]!.destroy();
    send(window, "pointermove", 60);
    expect(text(0)).toBe("v50");
    time.release();
    await sleep(1300);
    expect([text(0), text(1)]).toEqual(["v50", "now"]);
  });
});
