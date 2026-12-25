// `@rivetjs/cdk/home-plan` in Chromium: what is drawn, light that walls stop, turning, rooms, and nothing at rest.
import { afterEach, expect, test, vi } from "vitest";
import {
  attachHomePlan,
  createHomePainter,
  homePaint,
  type HomeMoment,
  type HomePlanOptions,
  type HomePlanShape,
  type HomePlanStates,
} from "../home-plan/index.tsx";

const HOME: HomePlanShape = {
  rooms: [
    { id: "a", name: "A", box: [0, 0, 100, 100] },
    { id: "b", name: "B", box: [100, 0, 200, 100] },
  ],
  walls: [
    [0, 0, 200, 0],
    [0, 100, 200, 100],
    [0, 0, 0, 100],
    [200, 0, 200, 100],
    [100, 0, 100, 100],
  ],
  doors: [{ id: "door", name: "Door", line: [40, 100, 70, 100] }],
  lamps: [
    { id: "one", name: "One", at: [50, 50], reach: 90 },
    { id: "two", name: "Two", at: [150, 50], reach: 90 },
  ],
  furniture: [{ box: [10, 70, 40, 90], height: 10 }],
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
let clean: (() => void) | undefined;
afterEach(() => {
  clean?.();
  clean = undefined;
  vi.restoreAllMocks();
});

type Given = { -readonly [name in keyof HomePlanOptions]?: HomePlanOptions[name] };
async function mount(given: Given = {}, style = "") {
  const host = document.createElement("div");
  host.innerHTML = `<div tabindex="0" style="position:relative;width:480px;height:320px;touch-action:pan-y;--home-plan-card:#ffffff;${style}">
    <canvas data-home-plan-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
    <button data-home-plan-room="a" style="position:absolute;inset:0"></button><button data-home-plan-room="b" style="position:absolute;inset:0"></button>
    <div data-home-plan-tag="a" style="position:absolute;left:0;top:0">A</div></div>`;
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  const options: Given & { plan: HomePlanShape; states: HomePlanStates } = { plan: HOME, states: {}, standDelay: 0, ...given };
  const home = attachHomePlan(root, options);
  clean = () => {
    home.destroy();
    host.remove();
  };
  await frame();
  await frame();
  const canvas = root.querySelector("canvas")!;
  /** Color at a place of the flat plan. */
  const pixel = (x: number, y: number): number[] => {
    const unit = Math.min(480 / 242, 320 / 142);
    const fine = canvas.width / 480;
    return [
      ...canvas
        .getContext("2d")!
        .getImageData((240 + (x - 100) * unit) * fine, (160 + (y - 50) * unit) * fine, 1, 1)
        .data.slice(0, 3),
    ];
  };
  return { root, options, home, canvas, pixel, picture: () => canvas.toDataURL() };
}
const rest = async (canvas: HTMLCanvasElement): Promise<void> => {
  for (let last = "", same = 0; same < 4;) {
    await sleep(40);
    const now = canvas.toDataURL();
    same = now === last ? same + 1 : 0;
    last = now;
  }
};

test("a lamp lights its own room and not the one behind the wall", async () => {
  const { pixel, options, home, canvas } = await mount();
  const [a, b] = [pixel(70, 40), pixel(115, 40)];
  expect(a).toEqual(b);
  options.states = { one: { value: 1 } };
  home.update();
  await rest(canvas);
  expect(pixel(70, 40)[0]).toBeGreaterThan(a[0]! + 10);
  expect(pixel(115, 40)).toEqual(b);
});

test("a lamp has its own color, and changes to the next one", async () => {
  const { pixel, options, home, canvas } = await mount({ states: { one: { value: { tone: { kind: "color", color: "hsb(0, 100%, 100%)" } } } } });
  const red = pixel(58, 40);
  expect(red[0]).toBeGreaterThan(red[2]! + 20);
  options.states = { one: { value: { tone: { kind: "color", color: "hsb(240, 100%, 100%)" } } } };
  home.update();
  await rest(canvas);
  const blue = pixel(58, 40);
  expect(blue[2]).toBeGreaterThan(blue[0]! + 20);
});

test("a door that did not answer gets a red dot, for as long as it has not", async () => {
  const { pixel, options, home, canvas } = await mount();
  // The middle of the door, over its wall.
  const wall = pixel(55, 100);
  options.states = { door: { value: 0, asked: 1 } };
  home.update();
  await sleep(250);
  expect(pixel(55, 100)).not.toEqual(wall);
  options.states = { door: { value: 0, isUnanswered: true } };
  home.update();
  await rest(canvas);
  const [r, g] = pixel(55, 100);
  expect(r).toBeGreaterThan(g! + 100);
  options.states = { door: { value: 0 } };
  home.update();
  await rest(canvas);
  expect(pixel(55, 100)).toEqual(wall);
});

test("the flat plan leaves room at the top", async () => {
  const { root, options, home, canvas } = await mount();
  const tag = root.querySelector<HTMLElement>("[data-home-plan-tag]")!;
  const before = tag.getBoundingClientRect().top;
  options.top = 30;
  home.update();
  await rest(canvas);
  // The width decides the size here: the plan only moves down, by half of it.
  expect(tag.getBoundingClientRect().top - before).toBeCloseTo(15, 0);
});

test("nothing is drawn at rest, and it pulses only while a device is asked", async () => {
  const { canvas, options, home } = await mount({ is3d: true, states: { one: { value: 0.5 } } });
  await rest(canvas);
  const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
  await sleep(300);
  expect(drawn).toHaveBeenCalledTimes(0);
  options.states = { one: { value: 0.5, asked: 1 } };
  home.update();
  await sleep(300);
  expect(drawn.mock.calls.length).toBeGreaterThan(5);
  options.states = { one: { value: 0.5, isUnanswered: true } };
  home.update();
  await rest(canvas);
  drawn.mockClear();
  await sleep(200);
  expect(drawn).toHaveBeenCalledTimes(0);
});

test("stands up after it was seen, and lies down again", async () => {
  const { root, canvas, options, home, picture } = await mount({ is3d: true, standDelay: 200 });
  const flat = picture();
  expect(root.dataset.view).toBe("flat");
  await sleep(350);
  expect(root.dataset.view).toBe("3d");
  await rest(canvas);
  expect(picture()).not.toBe(flat);
  options.is3d = false;
  home.update();
  await rest(canvas);
  expect(root.dataset.view).toBe("flat");
  expect(picture()).toBe(flat);
});

const send = (target: EventTarget, type: string, x: number, y = 150) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
  );

test("a finger turns it, buttons and arrow keys do the same, a swipe up does nothing", async () => {
  const turned: number[] = [];
  const { root, canvas, home, picture } = await mount({ is3d: true, onTurnEnd: (degrees) => void turned.push(Math.round(degrees)) });
  await rest(canvas);
  const before = picture();
  send(root, "pointerdown", 100);
  send(root, "pointermove", 103, 190);
  send(root, "pointermove", 160, 230);
  send(root, "pointerup", 160, 230);
  await sleep(60);
  expect(picture()).toBe(before);

  send(root, "pointerdown", 100);
  send(root, "pointermove", 110);
  send(root, "pointermove", 210);
  await frame();
  await frame();
  expect(root.dataset.dragging).toBe("");
  const held = picture();
  expect(held).not.toBe(before);
  // Held still, then let go: it stays.
  await sleep(150);
  send(root, "pointermove", 210);
  send(root, "pointerup", 210);
  await rest(canvas);
  expect(turned).toEqual([-68]);
  home.turnBy(-90);
  home.turnBy(-90);
  await rest(canvas);
  await vi.waitFor(() => expect(turned.at(-1)).toBe(-248));
  root.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
  await vi.waitFor(() => expect(turned.at(-1)).toBe(-218), { timeout: 3000 });
});

test("a flat plan does not turn", async () => {
  const turned = vi.fn();
  const { root, canvas, picture } = await mount({ onTurnEnd: turned });
  await rest(canvas);
  const before = picture();
  send(root, "pointerdown", 100);
  send(root, "pointermove", 110);
  send(root, "pointermove", 210);
  send(root, "pointerup", 210);
  const key = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true });
  root.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
  await sleep(1200);
  expect(picture()).toBe(before);
  // Nor in secret, to be seen once it stands up.
  expect(turned).not.toHaveBeenCalled();
});

test("rooms are pressed where they are seen, and an open room fills the view", async () => {
  const { root, canvas, options, home } = await mount({ is3d: true });
  await rest(canvas);
  const [a, b] = [...root.querySelectorAll<HTMLElement>("[data-home-plan-room]")];
  expect(a!.style.clipPath).toMatch(/^polygon\(/);
  expect(a!.style.clipPath).not.toBe(b!.style.clipPath);
  const box = root.getBoundingClientRect();
  const tag = root.querySelector<HTMLElement>("[data-home-plan-tag]")!.getBoundingClientRect();
  // The name stands in the middle of its room: a press there hits that room.
  const hit = document.elementsFromPoint(tag.left + tag.width / 2, tag.top + tag.height / 2);
  expect(hit).toContain(a);
  expect(hit).not.toContain(b);
  expect(tag.left).toBeGreaterThan(box.left);
  const outline = a!.style.clipPath;
  options.room = "a";
  home.update();
  await rest(canvas);
  expect(a!.style.clipPath).not.toBe(outline);
  options.room = null;
  home.update();
  await rest(canvas);
  expect(a!.style.clipPath).toBe(outline);
});

test("from one room to the next the camera glides, and turns round half way", async () => {
  const { root, canvas, options, home, picture } = await mount({ room: "a" });
  await rest(canvas);
  const tag = root.querySelector<HTMLElement>("[data-home-plan-tag]")!;
  const left = () => Number(/translate\(([-\d.]+)px/.exec(tag.style.transform)![1]);
  const [atA, pictureA] = [left(), picture()];
  const go = async (room: string | null, frames: number) => {
    options.room = room;
    home.update();
    const seen: number[] = [];
    for (let n = 0; n < frames; n++) {
      await frame();
      seen.push(left());
    }
    return seen;
  };
  const way = await go("b", 60);
  await rest(canvas);
  const atB = left();
  const whole = Math.abs(atB - atA);
  expect(whole).toBeGreaterThan(100);
  const steps = way.map((x, n) => Math.abs(x - (way[n - 1] ?? atA)));
  // A jump would be the whole way in one step.
  expect(Math.max(...steps)).toBeLessThan(whole * 0.5);
  expect(way.filter((x) => Math.abs(x - atA) > whole * 0.05 && Math.abs(x - atB) > whole * 0.05).length).toBeGreaterThan(3);

  // Back, and round again on the way: no jump either, and the end is the same picture.
  const back = await go("a", 6);
  const again = await go("b", 40);
  expect(Math.abs(again[0]! - back.at(-1)!)).toBeLessThan(whole * 0.5);
  await go("a", 1);
  await rest(canvas);
  expect(picture()).toBe(pictureA);
});

test("colors in any form of CSS, words follow the card", async () => {
  const { root, pixel, home, canvas } = await mount({}, "--home-plan-floor:oklch(0.7 0.1 150);--home-plan-card:rgb(20 20 24)");
  expect(root.dataset.tone).toBe("dark");
  expect(root.dataset.floorTone).toBe("light");
  const [r, g, b] = pixel(75, 20);
  expect(g).toBeGreaterThan(r!);
  expect(g).toBeGreaterThan(b!);
  root.style.setProperty("--home-plan-card", "#fff");
  root.style.setProperty("--home-plan-floor", "#102030");
  home.update();
  await rest(canvas);
  expect(root.dataset.tone).toBe("light");
  expect(root.dataset.floorTone).toBe("dark");
  expect(pixel(75, 20)).toEqual([16, 32, 48]);
});

test("after destroy nothing is drawn and no key is heard", async () => {
  const { root, canvas, home } = await mount({ is3d: true });
  await rest(canvas);
  home.destroy();
  const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
  const key = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true });
  root.dispatchEvent(key);
  home.update();
  await sleep(100);
  expect(key.defaultPrevented).toBe(false);
  expect(drawn).toHaveBeenCalledTimes(0);
});

test("the picture in two halves: what is drawn between them lies on the floor, under what stands", () => {
  const painter = createHomePainter(HOME, document);
  const paint = homePaint([255, 255, 255], {});
  const lamp = { level: 0, colors: undefined, version: 0, isAsked: false, isLost: false };
  const moment: HomeMoment = {
    width: 480,
    height: 320,
    top: 0,
    // From behind: nothing stands between the eye and the furniture.
    yaw: 180,
    stand: 1,
    open: {},
    lamps: { one: lamp, two: lamp },
    blinds: {},
    doors: { door: 0 },
    daylight: 0,
    marks: { door: { share: 0, isAsked: false, isLost: false } },
    time: 0,
  };
  const page = () => Object.assign(document.createElement("canvas"), { width: 480, height: 320 }).getContext("2d")!;
  const [whole, halves, garden] = [page(), page(), page()];
  painter.draw(whole, moment, paint);
  painter.ground(halves, moment, paint);
  painter.things();
  expect(halves.canvas.toDataURL()).toBe(whole.canvas.toDataURL());

  painter.ground(garden, moment, paint);
  painter.onFloor((pen) => {
    pen.fillStyle = "#00ff00";
    pen.fillRect(5, 60, 90, 38);
  });
  painter.things();
  const seen = (x: number, y: number, z = 0) => {
    const [left, top] = painter.at(x, y, z);
    return [...garden.getImageData(Math.round(left), Math.round(top), 1, 1).data.slice(0, 3)];
  };
  expect(seen(70, 75)).toEqual([0, 255, 0]);
  expect(seen(25, 80, 10)).not.toEqual([0, 255, 0]);
});
