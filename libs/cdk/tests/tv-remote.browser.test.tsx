// `@rivetjs/cdk/tv-remote` in Chromium: swipes with their speed, the volume under a finger, rows whose focus follows, the opened picture.
import { afterEach, describe, expect, it } from "vitest";
import { attachTvPad, attachTvShelves, attachTvVolume, tvLevelPlace, type TvPlace } from "../tv-remote/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void)[] = [];
afterEach(() => {
  for (const run of detach) run();
  detach = [];
  host?.remove();
});
const put = (html: string) => {
  host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host;
};
const fire = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerId: 1,
      isPrimary: true,
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons: 1,
      clientX: x,
      clientY: y,
      pointerType: "touch",
    }),
  );
/** `wait` between two moves: long is slow. */
const swipe = async (target: Element, dx: number, dy: number, wait = 30, steps = 8, stay = 0) => {
  const box = target.getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  fire(target, "pointerdown", x, y);
  for (let i = 1; i <= steps; i++) {
    fire(target, "pointermove", x + (dx * i) / steps, y + (dy * i) / steps);
    await sleep(wait);
  }
  if (stay) {
    await sleep(stay);
    fire(target, "pointermove", x + dx, y + dy);
  }
  fire(target, "pointerup", x + dx, y + dy);
};

function mountPad() {
  const pad = put(
    `<div data-tv-pad tabindex="0" style="position:relative;width:260px;height:170px;touch-action:none"><span data-tv-knob><i data-tv-knob-face></i></span><button>Up</button></div>`,
  ).firstElementChild as HTMLElement;
  const seen: string[] = [];
  const leans: [number, number][] = [];
  const state = { isDisabled: false };
  const remote = attachTvPad(pad, {
    get isDisabled() {
      return state.isDisabled;
    },
    onMove: (direction, steps) => seen.push(`${direction} ${steps}`),
    onSelect: () => seen.push("ok"),
    onBack: () => seen.push("back"),
    onLean: (x, y) => leans.push([x, y]),
  });
  detach.push(remote.destroy);
  pad.addEventListener("pointerdown", (event) => remote.press(event));
  pad.addEventListener("keydown", (event) => remote.key(event));
  return { pad, seen, leans, state };
}

describe("tv pad", () => {
  it("a slow swipe makes a step for its way, and leans before it", async () => {
    const { pad, seen, leans } = mountPad();
    await swipe(pad, 70, 0, 30, 8, 150);
    expect(seen).toEqual(["right 1"]);
    expect(Math.max(...leans.map(([x]) => x))).toBeGreaterThan(0.7);
    expect(leans.at(-1)).toEqual([0, 0]);
    await swipe(pad, 0, -60, 30, 8, 150);
    expect(seen).toEqual(["right 1", "up 1"]);
  });

  it("a quick one goes on by its speed, up to three", async () => {
    const { pad, seen } = mountPad();
    await swipe(pad, -48, 0, 8, 4);
    const steps = seen.map((each) => each.split(" ")).filter(([way]) => way === "left");
    expect(steps.length).toBe(seen.length);
    expect(Number(steps.at(-1)![1])).toBeGreaterThanOrEqual(1);
    expect(Number(steps.at(-1)![1])).toBeLessThanOrEqual(3);
  });

  it("a slanted swipe is one step, not two", async () => {
    const { pad, seen } = mountPad();
    await swipe(pad, 62, 34, 30, 8, 150);
    expect(seen).toEqual(["right 1"]);
  });

  it("a tap and Enter are OK, a button on the pad stays a button, Escape is back", () => {
    const { pad, seen, state } = mountPad();
    const box = pad.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"]) fire(pad, type, box.left + 90, box.top + 90);
    expect(seen).toEqual(["ok"]);
    for (const type of ["pointerdown", "pointerup"]) fire(pad.querySelector("button")!, type, box.left + 5, box.top + 5);
    expect(seen).toEqual(["ok"]);
    for (const key of ["Enter", "ArrowDown", "Escape"]) pad.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    expect(seen).toEqual(["ok", "ok", "down 1", "back"]);
    state.isDisabled = true;
    pad.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    for (const type of ["pointerdown", "pointerup"]) fire(pad, type, box.left + 90, box.top + 90);
    expect(seen).toHaveLength(4);
  });
});

describe("tv volume", () => {
  const mount = () => {
    const root = put(
      `<div data-tv-volume style="position:relative;width:72px;height:200px;touch-action:none"><i data-tv-level style="position:absolute;inset:0;transform:${tvLevelPlace(0.3)}"></i><input data-tv-input type="range" min="0" max="100" step="5" value="30"></div>`,
    ).firstElementChild as HTMLElement;
    const seen: number[] = [];
    const state = { volume: 0.3 };
    const volume = attachTvVolume(root, {
      get volume() {
        return state.volume;
      },
      onChange: (next) => seen.push((state.volume = next)),
    });
    detach.push(volume.destroy);
    root.addEventListener("pointerdown", (event) => volume.press(event));
    const level = root.querySelector<HTMLElement>("[data-tv-level]")!;
    return { root, volume, seen, state, input: root.querySelector("input")!, shift: () => new DOMMatrix(getComputedStyle(level).transform).f };
  };

  it("moves from where it is, and says whole percents only when they change", async () => {
    const { root, seen, shift } = mount();
    await swipe(root, 0, -40, 16, 8, 100);
    expect(seen.at(-1)).toBeCloseTo(0.5, 1);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.every((each) => Number.isInteger(Math.round(each * 1e6) / 1e4))).toBe(true);
    expect(shift()).toBeCloseTo(200 * (1 - seen.at(-1)!), -1);
    await swipe(root, 0, 90, 8, 8);
    await swipe(root, 0, 90, 8, 8);
    expect(seen.at(-1)).toBe(0);
  });

  it("a tap is one step, keys come through the slider, and a volume from elsewhere is only shown", async () => {
    const { root, volume, seen, state, input, shift } = mount();
    const box = root.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"]) fire(root, type, box.left + 30, box.top + 20);
    expect(seen).toEqual([0.35]);
    input.value = "60";
    volume.input();
    expect(seen).toEqual([0.35, 0.6]);
    state.volume = 0.1;
    volume.refresh();
    await sleep(900);
    expect(seen).toHaveLength(2);
    expect(shift()).toBeCloseTo(180, 0);
    expect(input.value).toBe("10");
  });
});

describe("tv shelves", () => {
  const mount = (direction = "ltr", start: TvPlace = { row: 0, column: 0 }) => {
    const row = `<div data-tv-row style="position:relative;display:flex;gap:10px;margin:20px 14px">${`<span data-tv-item style="flex:none;width:96px;height:56px"></span>`.repeat(6)}</div>`;
    const root = put(
      `<div data-tv-shelves dir="${direction}" style="position:relative;width:320px;height:196px;overflow:hidden">${row}${row}<div data-tv-full style="position:absolute;inset:0;transform-origin:0 0;visibility:hidden"></div></div>`,
    ).firstElementChild as HTMLElement;
    const state = { place: start, isOpen: false, closed: 0 };
    const shelves = attachTvShelves(root, {
      get place() {
        return state.place;
      },
      get isOpen() {
        return state.isOpen;
      },
      onClosed: () => state.closed++,
    });
    detach.push(shelves.destroy);
    const item = ({ row: r, column }: TvPlace) => root.querySelectorAll("[data-tv-row]")[r]!.children[column] as HTMLElement;
    const go = (place: TvPlace) => {
      state.place = place;
      shelves.refresh();
    };
    const middle = (place: TvPlace) => {
      const [box, frame] = [item(place).getBoundingClientRect(), root.getBoundingClientRect()];
      return box.left + box.width / 2 - frame.left;
    };
    return { root, state, shelves, item, go, middle, full: root.querySelector<HTMLElement>("[data-tv-full]")! };
  };

  it("the focused picture goes to the middle, never past the ends, from both sides", async () => {
    const { go, middle, shelves } = mount();
    go({ row: 0, column: 2 });
    await sleep(800);
    expect(middle({ row: 0, column: 2 })).toBeCloseTo(160, 0);
    go({ row: 0, column: 5 });
    await sleep(800);
    expect(middle({ row: 0, column: 5 })).toBeCloseTo(320 - 14 - 48, 0);
    expect(shelves.next("right", 3)).toEqual({ row: 0, column: 5 });
    expect(shelves.next("left", 2)).toEqual({ row: 0, column: 3 });
    for (const run of detach) run();
    host!.remove();
    const rtl = mount("rtl");
    rtl.go({ row: 0, column: 2 });
    await sleep(800);
    expect(rtl.middle({ row: 0, column: 2 })).toBeCloseTo(160, 0);
    rtl.go({ row: 0, column: 5 });
    await sleep(800);
    expect(rtl.middle({ row: 0, column: 5 })).toBeCloseTo(14 + 48, 0);
    expect(rtl.shelves.next("right", 1)).toEqual({ row: 0, column: 4 });
  });

  it("down goes to the picture that is seen below", async () => {
    const { go, shelves } = mount();
    go({ row: 0, column: 5 });
    await sleep(800);
    // The other row still stands at its start: three pictures are seen there.
    expect(shelves.next("down", 1)).toEqual({ row: 1, column: 2 });
    expect(shelves.next("up", 1)).toEqual({ row: 0, column: 5 });
  });

  it("the picture grows out of its place and goes back into it, also turned round on the way", async () => {
    const { root, state, shelves, item, full } = mount("ltr", { row: 1, column: 1 });
    const seen = () => {
      const [box, cut] = [full.getBoundingClientRect(), getComputedStyle(full).clipPath];
      const scale = new DOMMatrix(getComputedStyle(full).transform).a;
      const [y = 0, x = 0] = [...cut.matchAll(/([\d.]+)px/g)].map(([, each]) => Number(each) * scale);
      return { left: box.left + x, top: box.top + y, width: box.width - 2 * x, height: box.height - 2 * y };
    };
    const place = item({ row: 1, column: 1 }).getBoundingClientRect();
    state.isOpen = true;
    shelves.refresh();
    for (const side of ["left", "top", "width", "height"] as const) expect(Math.abs(seen()[side] - place[side])).toBeLessThan(2);
    expect(getComputedStyle(item({ row: 1, column: 1 })).visibility).toBe("hidden");
    await sleep(900);
    expect(seen().width).toBeCloseTo(root.offsetWidth, 0);
    state.isOpen = false;
    shelves.refresh();
    // Held still, so a slow machine cannot make a step of it.
    const [flight] = full.getAnimations();
    flight!.pause();
    flight!.currentTime = 60;
    const before = seen().width;
    state.isOpen = true;
    shelves.refresh();
    expect(Math.abs(seen().width - before)).toBeLessThan(2);
    state.isOpen = false;
    shelves.refresh();
    await sleep(900);
    expect(getComputedStyle(full).visibility).toBe("hidden");
    expect(getComputedStyle(item({ row: 1, column: 1 })).visibility).toBe("visible");
    expect(state.closed).toBe(1);
  });

  it("Home while a far picture is open: the row stands at its new place at once, so the picture finds it", async () => {
    const { state, shelves, item } = mount("ltr", { row: 1, column: 3 });
    state.isOpen = true;
    shelves.refresh();
    await sleep(900);
    state.place = { row: 1, column: 2 };
    state.isOpen = false;
    shelves.refresh();
    const place = item({ row: 1, column: 2 }).getBoundingClientRect().left;
    await sleep(900);
    expect(item({ row: 1, column: 2 }).getBoundingClientRect().left).toBeCloseTo(place, 0);
  });

  it("leans the focused picture only while a finger is on its way", () => {
    const { shelves, item } = mount();
    const first = item({ row: 0, column: 0 });
    shelves.lean(0.5, 0);
    expect(first.style.getPropertyValue("--tv-lean-x")).toBe("4.5px");
    expect(first.hasAttribute("data-leaning")).toBe(true);
    shelves.lean(0, 0);
    expect(first.hasAttribute("data-leaning")).toBe(false);
  });
});

it("other rows: the focused picture is brought to the middle again, and a knob or a level may be missing", async () => {
  const cell = `<span data-tv-item style="display:block;flex:none;width:96px;height:56px"></span>`;
  const root = put(
    `<div style="position:relative;width:300px;height:190px;overflow:hidden"><div data-tv-row style="position:relative;display:flex;width:300px">${cell.repeat(8)}</div></div>`,
  ).firstElementChild as HTMLElement;
  let place: TvPlace = { row: 0, column: 3 };
  const shelves = attachTvShelves(root, {
    get place() {
      return place;
    },
    isOpen: false,
  });
  detach.push(() => shelves.destroy());
  const [row, film] = [root.querySelector<HTMLElement>("[data-tv-row]")!, root.querySelectorAll<HTMLElement>("[data-tv-item]")[3]!];
  const middle = () => film.getBoundingClientRect().left + 48 - root.getBoundingClientRect().left;
  await sleep(50);
  expect(middle()).toBeCloseTo(150, 0);
  row.insertAdjacentHTML("afterbegin", cell);
  place = { row: 0, column: 4 };
  shelves.refresh();
  await sleep(900);
  expect(middle()).toBeCloseTo(150, 0);
  // The one before it goes and another film takes its number.
  row.firstElementChild!.remove();
  shelves.refresh();
  await sleep(900);
  expect(film.nextElementSibling!.getBoundingClientRect().left + 48 - root.getBoundingClientRect().left).toBeCloseTo(150, 0);

  host!.remove();
  const pad = put(`<div data-tv-pad style="width:200px;height:150px"></div>`).firstElementChild as HTMLElement;
  let taps = 0;
  const touch = attachTvPad(pad, { onMove() {}, onSelect: () => taps++ });
  detach.push(() => touch.destroy());
  pad.addEventListener("pointerdown", (event) => touch.press(event));
  await swipe(pad, 20, 0, 5);
  touch.key(new KeyboardEvent("keydown", { key: "ArrowUp" }));
  const bar = put(`<div data-tv-volume style="width:70px;height:200px"></div>`).firstElementChild as HTMLElement;
  const sound = attachTvVolume(bar, { volume: 0.3, onChange() {} });
  detach.push(() => sound.destroy());
  sound.refresh();
  expect(taps).toBe(0);
});
