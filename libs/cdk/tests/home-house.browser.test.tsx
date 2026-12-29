// `@rivetjs/cdk/home-plan/house` in Chromium: floors, the rail under a finger, the whole house, stairs, drawings of the app, zoom.
import { afterEach, expect, test, vi } from "vitest";
import { attachHomeHouse, type HomeHouseOptions } from "../home-plan/house.ts";
import type { HomeLayer } from "../home-plan/index.tsx";
import { HOUSE } from "./house-fixture.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
let clean: (() => void) | undefined;
afterEach(() => {
  clean?.();
  clean = undefined;
  vi.restoreAllMocks();
});

type Given = { -readonly [name in keyof HomeHouseOptions]?: HomeHouseOptions[name] };
async function mount(given: Given = {}, more = "") {
  const host = document.createElement("div");
  const all = `style="position:absolute;inset:0"`;
  host.innerHTML = `<div tabindex="0" style="position:relative;width:480px;height:360px;touch-action:pan-y;--home-plan-card:#ffffff">
    <canvas data-home-plan-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
    ${["a", "b", "c", "d"].map((id) => `<button data-home-plan-room="${id}" ${all}></button><span data-home-plan-tag="${id}" style="position:absolute;left:0;top:0">${id}</span>`).join("")}
    ${["down", "up"].map((id) => `<button data-home-plan-floor="${id}" ${all}></button><span data-home-plan-floor-tag="${id}" style="position:absolute;left:0;top:0">${id}</span>`).join("")}
    <button data-home-plan-stairs="b d" style="position:absolute;left:0;top:0">Up</button>
    <button data-home-plan-stairs="d b" style="position:absolute;left:0;top:0">Down</button>
    <div data-home-plan-rail style="position:absolute;right:10px;bottom:10px;width:44px">${["up", "down"].map((id) => `<button role="radio" data-home-plan-pick="${id}" style="display:block;width:44px;height:44px">${id}</button>`).join("")}</div>
    ${more}</div>`;
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  const calls: string[] = [];
  const options: Given & Pick<HomeHouseOptions, "plan" | "states"> = {
    plan: HOUSE,
    states: {},
    standDelay: 0,
    onFloor(id) {
      calls.push(`floor ${id}`);
      options.floor = id;
      home.update();
    },
    onWhole(is) {
      calls.push(`whole ${is}`);
      options.isWhole = is;
      home.update();
    },
    onRoom(id) {
      calls.push(`room ${id}`);
      options.room = id;
      home.update();
    },
    ...given,
  };
  const home = attachHomeHouse(root, options);
  clean = () => {
    home.destroy();
    host.remove();
  };
  await frame();
  await frame();
  const get = (name: string, id: string) => root.querySelector<HTMLElement>(`[data-home-plan-${name}="${id}"]`)!;
  const set = (next: Given) => {
    Object.assign(options, next);
    home.update();
  };
  return { root, options, home, calls, get, set, canvas: root.querySelector("canvas")!, rail: root.querySelector<HTMLElement>("[data-home-plan-rail]")! };
}
const rest = async (canvas: HTMLCanvasElement): Promise<void> => {
  for (let last = "", same = 0; same < 4;) {
    await sleep(40);
    // The last way of a spring is less than a pixel: the picture alone would rest too early.
    const now = canvas.toDataURL() + canvas.parentElement!.querySelector<HTMLElement>("[data-home-plan-rail]")!.style.cssText;
    same = now === last ? same + 1 : 0;
    last = now;
  }
};
const floorOf = (rail: HTMLElement) => Number(rail.style.getPropertyValue("--floor"));
const send = (target: Element, type: string, x: number, y: number, more: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 7,
      isPrimary: true,
      buttons: type === "pointerup" ? 0 : 1,
      pointerType: "touch",
      ...more,
    }),
  );
const isHit = (element: HTMLElement) => element.style.clipPath.startsWith("polygon");

test("another floor comes, and only its names are seen", async () => {
  const { get, set, canvas, rail } = await mount();
  await rest(canvas);
  expect([get("tag", "a"), get("tag", "c")].map((tag) => tag.style.visibility)).toEqual(["", "hidden"]);
  const before = canvas.toDataURL();
  set({ floor: "up" });
  await rest(canvas);
  expect(floorOf(rail)).toBe(1);
  expect([get("tag", "a"), get("tag", "c")].map((tag) => tag.style.visibility)).toEqual(["hidden", ""]);
  expect(canvas.toDataURL()).not.toBe(before);
  set({ floor: "down" });
  await rest(canvas);
  expect(canvas.toDataURL()).toBe(before);
});

test("a floor that is turned round halfway goes on from where it is", async () => {
  const { set, rail } = await mount();
  set({ floor: "up" });
  await sleep(120);
  const halfway = floorOf(rail);
  expect(halfway).toBeGreaterThan(0.05);
  expect(halfway).toBeLessThan(1);
  set({ floor: "down" });
  await frame();
  await frame();
  expect(Math.abs(floorOf(rail) - halfway)).toBeLessThan(0.35);
});

test("the rail is pulled: the house follows 1:1, resists past the end, and lands with the speed of the release", async () => {
  const { rail, calls, canvas } = await mount();
  await rest(canvas);
  const { x, bottom } = rail.getBoundingClientRect();
  const [px, py] = [x + 20, bottom - 20];
  const pick = rail.lastElementChild!;
  send(pick, "pointerdown", px, py);
  send(pick, "pointermove", px, py - 5);
  // From here on it counts.
  send(pick, "pointermove", px, py - 5 - 11);
  await frame();
  await frame();
  expect(floorOf(rail)).toBeCloseTo(0.25, 2);
  expect(calls).toEqual([]);
  send(pick, "pointermove", px, py - 5 - 33);
  await frame();
  await frame();
  expect(floorOf(rail)).toBeCloseTo(0.75, 2);
  expect(calls).toEqual(["floor up"]);
  send(pick, "pointermove", px, py - 5 - 88);
  await frame();
  await frame();
  expect(floorOf(rail)).toBeGreaterThan(1);
  expect(floorOf(rail)).toBeLessThan(1.17);
  await sleep(150);
  send(pick, "pointermove", px, py - 5 - 88);
  send(pick, "pointerup", px, py - 5 - 88);
  await rest(canvas);
  expect(floorOf(rail)).toBe(1);
  expect(calls).toEqual(["floor up"]);
});

test("an app that keeps its floor is followed after the rail is let go", async () => {
  const { rail, canvas } = await mount({ onFloor() {} });
  await rest(canvas);
  const { x, bottom } = rail.getBoundingClientRect();
  const pick = rail.lastElementChild!;
  send(pick, "pointerdown", x + 20, bottom - 20);
  for (const way of [5, 30, 49]) send(pick, "pointermove", x + 20, bottom - 20 - way);
  await sleep(120);
  send(pick, "pointerup", x + 20, bottom - 69);
  await sleep(50);
  await rest(canvas);
  expect(floorOf(rail)).toBe(0);
});

test("the whole house: floors apart, their names, and every floor is pressed where it is", async () => {
  const { get, set, canvas, rail, root } = await mount();
  await rest(canvas);
  expect(get("floor-tag", "up").style.visibility).toBe("hidden");
  set({ isWhole: true });
  await rest(canvas);
  expect(rail.style.getPropertyValue("--apart")).toBe("1.0000");
  expect(root.dataset.view).toBe("3d");
  expect(["down", "up"].map((id) => get("floor-tag", id).style.visibility)).toEqual(["", ""]);
  expect(["a", "c"].map((id) => get("tag", id).style.visibility)).toEqual(["hidden", "hidden"]);
  const top = (element: HTMLElement) => Number(/px (-?[\d.]+)px/.exec(element.style.clipPath)![1]);
  expect(top(get("floor", "up"))).toBeLessThan(top(get("floor", "down")));
});

test("the floors of a whole house that still lies flat are apart, and so are their names", async () => {
  const { get } = await mount({ isWhole: true, standDelay: 5000 });
  await frame();
  const [down, up] = ["down", "up"].map((id) => get("floor-tag", id).getBoundingClientRect().y);
  expect(down! - up!).toBeGreaterThan(40);
});

test("the name of a floor slides to the corner in front while the house stands up, it never jumps there", async () => {
  const { get, canvas, root } = await mount({ isWhole: true });
  const name = get("floor-tag", "down");
  const places: number[] = [];
  const note = () => void places.push(name.getBoundingClientRect().x + name.offsetWidth / 2 - root.getBoundingClientRect().x);
  note();
  const watch = new MutationObserver(note);
  watch.observe(name, { attributes: true, attributeFilter: ["style"] });
  await rest(canvas);
  watch.disconnect();
  const steps = places.slice(1).map((place, i) => Math.abs(place - places[i]!));
  expect(Math.abs(places.at(-1)! - places[0]!)).toBeGreaterThan(40);
  expect(Math.max(...steps)).toBeLessThan(35);
});

test("the name of a floor that gets longer at rest stays inside the card", async () => {
  const { get, set, canvas, root } = await mount();
  set({ isWhole: true });
  await rest(canvas);
  const name = get("floor-tag", "down");
  // As a text on its way to other words does it: no node comes or goes.
  name.style.width = "300px";
  await frame();
  await frame();
  const [card, tag] = [root.getBoundingClientRect(), name.getBoundingClientRect()];
  expect(tag.left).toBeGreaterThanOrEqual(card.left + 7);
  expect(tag.right).toBeLessThanOrEqual(card.right);
});

test("nothing can be pressed while the camera moves", async () => {
  const { get, set, canvas } = await mount();
  await rest(canvas);
  expect(isHit(get("room", "a"))).toBe(true);
  set({ floor: "up" });
  await frame();
  await frame();
  expect(isHit(get("room", "a"))).toBe(false);
  await rest(canvas);
  expect(isHit(get("room", "c"))).toBe(true);
});

test("stairs are shown in the room they stand in, and a room brings its floor", async () => {
  const { get, set, canvas, rail } = await mount();
  await rest(canvas);
  expect(get("stairs", "b d").style.visibility).toBe("hidden");
  set({ room: "b" });
  await rest(canvas);
  expect(get("stairs", "b d").style.visibility).toBe("");
  set({ room: "d" });
  await rest(canvas);
  expect(floorOf(rail)).toBe(1);
  expect(get("stairs", "b d").style.visibility).toBe("hidden");
  expect(get("stairs", "d b").style.visibility).toBe("");
});

test("Page up and Page down change the floor and leave the room", async () => {
  const { root, calls } = await mount({ room: "a" });
  root.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true, cancelable: true }));
  expect(calls).toEqual(["room null", "floor up"]);
});

test("keys in a layer of the app over the plan belong to the app", async () => {
  const { root, calls } = await mount({ room: "a" });
  const overlay = document.createElement("div");
  overlay.setAttribute("data-home-plan-overlay", "");
  overlay.innerHTML = "<button>Dim</button>";
  root.append(overlay);
  overlay.firstElementChild!.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true, cancelable: true }));
  expect(calls).toEqual([]);
});

test("another house keeps the floor, also when a cellar is dug below it", async () => {
  const { home, set, canvas, rail, options } = await mount({ floor: "up" });
  await rest(canvas);
  const cellar = { id: "cellar", name: "Cellar", rooms: [{ id: "x", name: "X", box: [0, 0, 200, 100] as const }], walls: [] };
  home.setPlan({ ...HOUSE, floors: [cellar, ...HOUSE.floors] });
  await frame();
  await frame();
  expect(floorOf(rail)).toBe(2);
  expect(options.floor).toBe("up");
  set({ floor: "cellar" });
  await rest(canvas);
  expect(floorOf(rail)).toBe(0);
});

test("a layer draws on its floor and among the furniture, and its motion leaves the rooms pressable", async () => {
  let isRunning = true;
  const seen = { floors: new Set<string | undefined>(), things: 0 };
  const layer: HomeLayer = {
    floor({ pen, line }, floor) {
      seen.floors.add(floor.id);
      pen.fillStyle = "#ff0000";
      pen.fillRect(0, 0, 60, 40);
      line([[0, 0], [10, 10]], { color: "var(--home-plan-card)" }); // prettier-ignore
    },
    things: [
      {
        box: [20, 20, 40, 40],
        height: 12,
        room: "a",
        draw({ box }) {
          seen.things++;
          box([20, 20, 40, 40], { color: "gray", height: 12 });
        },
      },
    ],
    frame: () => isRunning,
  };
  const { get, canvas } = await mount({ layers: [layer] }, `<button data-home-plan-thing="0:0" style="position:absolute;inset:0"></button>`);
  await sleep(300);
  const drawn = seen.things;
  await sleep(100);
  expect(seen.things).toBeGreaterThan(drawn + 2);
  // It still draws, and yet everything can be pressed.
  expect(isHit(get("room", "a"))).toBe(true);
  expect(isHit(get("thing", "0:0"))).toBe(true);
  expect(seen.floors).toContain("down");
  isRunning = false;
  await rest(canvas);
  const last = seen.things;
  await sleep(200);
  expect(seen.things).toBe(last);
});

test("a layer comes and goes, and alone it makes the lamps step back", async () => {
  let isShown = false;
  const shares: number[] = [];
  const layer: HomeLayer = { floor: ({ share }) => shares.push(share), isShown: () => isShown, isAlone: true };
  const { home, canvas } = await mount({ layers: [layer], states: { one: { value: 1 } } });
  await rest(canvas);
  expect(shares).toEqual([]);
  const bright = canvas.toDataURL();
  isShown = true;
  home.update();
  await rest(canvas);
  expect(shares.at(-1)).toBe(1);
  expect(shares.some((share) => share > 0.1 && share < 0.9)).toBe(true);
  expect(canvas.toDataURL()).not.toBe(bright);
  isShown = false;
  home.update();
  await rest(canvas);
  expect(canvas.toDataURL()).toBe(bright);
});

test("a thing is lit under the mouse and with the focus of the keyboard", async () => {
  const active: boolean[] = [];
  const layer: HomeLayer = { things: [{ box: [20, 20, 40, 40], room: "a", draw: ({ isActive }) => void active.push(isActive) }] };
  const { get, canvas } = await mount({ layers: [layer] }, `<button data-home-plan-thing="0:0" style="position:absolute;inset:0"></button>`);
  await rest(canvas);
  expect(active.at(-1)).toBe(false);
  send(get("thing", "0:0"), "pointerover", 10, 10, { pointerType: "mouse" });
  await rest(canvas);
  expect(active.at(-1)).toBe(true);
  send(get("room", "a"), "pointerover", 10, 10, { pointerType: "mouse" });
  await rest(canvas);
  expect(active.at(-1)).toBe(false);
});

test("a pin stays inside the card, with its floor and its layer", async () => {
  const pin = `<span data-home-plan-marker data-floor="down" data-layer="0" data-inside data-at="0 50" style="position:absolute;left:0;top:0;width:300px">pin</span>`;
  const { root, set, canvas } = await mount({ layers: [{}] }, pin);
  await rest(canvas);
  const element = root.querySelector<HTMLElement>("[data-home-plan-marker]")!;
  expect(element.getBoundingClientRect().left - root.getBoundingClientRect().left).toBeCloseTo(8, 0);
  set({ floor: "up" });
  await rest(canvas);
  expect(element.style.visibility).toBe("hidden");
});

test("zoom: keys, the wheel with Ctrl, Escape first leaves the zoom; a plain wheel belongs to the page", async () => {
  const zooms: number[] = [];
  const { root, canvas } = await mount({ isZoomable: true, onZoom: (scale) => zooms.push(scale) });
  await rest(canvas);
  const key = (key: string) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    root.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const wheel = (init: WheelEventInit) => {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, clientX: 100, clientY: 100, ...init });
    root.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(wheel({ deltaY: 30 })).toBe(false);
  expect(key("Escape")).toBe(false);
  expect(key("+")).toBe(true);
  await rest(canvas);
  expect(zooms.at(-1)).toBeCloseTo(1.5);
  expect(root.dataset.zoomed).toBe("");
  expect(wheel({ deltaY: -20, ctrlKey: true })).toBe(true);
  expect(zooms.at(-1)).toBeGreaterThan(1.8);
  expect(key("Escape")).toBe(true);
  await rest(canvas);
  expect(zooms.at(-1)).toBe(1);
  expect(root.dataset.zoomed).toBeUndefined();
});

/** Synthetic fingers: `[x, y]` of all that are on the glass. */
const touch = (target: Element, type: string, points: readonly (readonly [number, number])[]) => {
  const { x, y } = target.getBoundingClientRect();
  const touches = points.map(([dx, dy], identifier) => new Touch({ identifier, target, clientX: x + dx, clientY: y + dy }));
  const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches, targetTouches: touches, changedTouches: touches });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

test("two fingers zoom around the point between them, one finger scrolls the page", async () => {
  const { root, canvas, get } = await mount({ isZoomable: true });
  await rest(canvas);
  expect(touch(root, "touchstart", [[200, 200]])).toBe(false);
  expect(touch(root, "touchmove", [[200, 150]])).toBe(false);
  touch(root, "touchend", []);
  const tag = get("tag", "a");
  const middle = () => {
    const { x, y, width, height } = tag.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    return [x + width / 2 - box.x, y + height / 2 - box.y] as const;
  };
  const [x, y] = middle();
  expect(touch(root, "touchstart", [[x - 20, y], [x + 20, y]])).toBe(true); // prettier-ignore
  expect(touch(root, "touchmove", [[x - 40, y], [x + 40, y]])).toBe(true); // prettier-ignore
  await frame();
  await frame();
  const [x1, y1] = middle();
  expect(root.dataset.zoomed).toBe("");
  // The name keeps its size and hangs on a corner when flat, on the middle when standing: a few pixels of slack.
  expect(Math.hypot(x1 - x, y1 - y)).toBeLessThan(24);
  touch(root, "touchend", []);
});

test("an open room that is pinched smaller is left", async () => {
  const { root, canvas, calls } = await mount({ isZoomable: true, room: "a" });
  await rest(canvas);
  touch(root, "touchstart", [[100, 200], [300, 200]]); // prettier-ignore
  touch(root, "touchmove", [[190, 200], [210, 200]]); // prettier-ignore
  touch(root, "touchend", []);
  expect(calls).toEqual(["room null"]);
  await rest(canvas);
  expect(root.dataset.zoomed).toBeUndefined();
});

test("two taps beside the house bring it closer, and back", async () => {
  const zooms: number[] = [];
  const { root, canvas } = await mount({ isZoomable: true, onZoom: (scale) => zooms.push(scale) });
  await rest(canvas);
  const { x, y } = root.getBoundingClientRect();
  const taps = () => {
    for (let i = 0; i < 2; i++) for (const type of ["pointerdown", "pointerup"]) send(root, type, x + 20, y + 340);
  };
  taps();
  expect(zooms.at(-1)).toBeCloseTo(2.2);
  await rest(canvas);
  taps();
  expect(zooms.at(-1)).toBe(1);
});

test("nothing is drawn at rest, and nothing after destroy", async () => {
  const { home, canvas, set } = await mount({ is3d: true, layers: [{ floor() {} }], isZoomable: true });
  await rest(canvas);
  const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
  await sleep(300);
  expect(drawn).toHaveBeenCalledTimes(0);
  home.destroy();
  set({ floor: "up" });
  await sleep(100);
  expect(drawn).toHaveBeenCalledTimes(0);
});

test("without a canvas nothing breaks", () => {
  const home = attachHomeHouse(document.createElement("div"), { plan: HOUSE, states: {} });
  home.update();
  home.setPlan(HOUSE);
  home.wake();
  home.turnBy(90);
  home.zoomBy(2);
  home.resetZoom();
  home.destroy();
});
