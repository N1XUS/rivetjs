// `@rivetjs/cdk/scenes` in Chromium: what is drawn at the first and the last frame, at rest and when interrupted; items that travel,
// turn into something else, arrive and leave; boxes; two parts; a finger; focus, words, content that changes its size, reduced motion.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachScenes, type ScenesController, type ScenesOptions } from "../scenes/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const CSS = `[hidden]{display:none!important}button{border:0;padding:0;font:inherit}
[data-scenes]{position:relative;display:flex;justify-content:center;align-items:flex-start;gap:10px;width:360px;font:15px/20px sans-serif}
[data-scenes-shapes]{position:absolute;inset:0}
[data-scene-part]{position:relative}[data-scene-part]:not(:has([data-scene-name]:not([hidden]))){display:none}
[data-scene-name]{position:relative;box-sizing:border-box;background:rgb(0,0,0);color:#fff;border-radius:30px}
[data-scenes-status],[data-scene-item]{position:absolute}[data-scene-surface]{position:absolute;inset:0;z-index:-1}`;
const at = (x: number, y: number, w: number, h = w, more = "") => `style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}"`;
const part = (html: string, attrs = "") => `<div data-scene-part ${attrs}><div data-scenes-clip><div data-scenes-clip>${html}</div></div></div>`;
const FIRST = part(
  `<div data-scene-name="small" data-scene-label="Small" style="width:120px;height:40px">
    <button data-scene-press aria-label="Open" style="position:absolute;inset:0"></button>
    <div data-scene-item="face" ${at(6, 6, 28, 28, "background:rgb(250,200,150)")}></div>
    <div data-scene-item="word" ${at(50, 10, 40, 20)}>one</div>
    <button data-scene-item="end" data-scene-box ${at(80, 8, 24, 24, "background:rgb(200,0,0);border-radius:12px")}><span data-scene-surface></span><span data-scene-item="icon" ${at(7, 7, 10)}>x</span></button>
  </div>
  <div data-scene-name="big" data-scene-label="Big" hidden style="width:300px;height:140px">
    <button data-scene-press aria-label="Close" style="position:absolute;inset:0"></button>
    <div data-scene-item="face" ${at(20, 20, 56, 56, "background:rgb(250,200,150)")}></div>
    <div data-scene-item="word" ${at(90, 24, 80, 20)}>two</div>
    <div data-scene-item="late" ${at(90, 60, 80, 20)}>more</div>
    <button data-scene-item="end" data-scene-box ${at(180, 88, 100, 40, "background:rgb(200,0,0);border-radius:20px")}><span data-scene-surface></span><span data-scene-item="icon" ${at(20, 15, 10)}>x</span><span data-scene-item="label" ${at(40, 10, 40, 20)}>End</span></button>
  </div>`,
  `data-scene-pull="small big"`,
);
const SECOND = part(`<div data-scene-name="two" hidden style="width:40px;height:40px"><div data-scene-item="n" ${at(10, 10, 20)}>2</div></div>`);

let host: HTMLElement | undefined;
let scenes: ScenesController | undefined;
afterEach(() => {
  scenes?.destroy();
  scenes = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

function mount(options: ScenesOptions = {}, html = FIRST) {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><div data-scenes data-scene="small"><div data-scenes-shapes></div>${html}<span data-scenes-status role="status"></span></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-scenes]")!;
  scenes = attachScenes(root, options);
  const scene = (name: string) => root.querySelector<HTMLElement>(`[data-scene-name~="${name}"]`)!;
  const item = (name: string, key: string) => scene(name).querySelector<HTMLElement>(`[data-scene-item="${key}"]`)!;
  return { root, scene, item, scenes };
}
const box = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x, y, width, height].map((value) => Math.round(value));
};
/** The outer edges of the pieces that draw the shape. */
const drawn = (root: Element) => {
  const rects = [...root.querySelectorAll("[data-scenes-shapes] > :nth-child(2) > div > *")].map((element) => element.getBoundingClientRect());
  const [left, top] = [Math.min(...rects.map((rect) => rect.left)), Math.min(...rects.map((rect) => rect.top))];
  return [left, top, Math.max(...rects.map((rect) => rect.right)) - left, Math.max(...rects.map((rect) => rect.bottom)) - top].map((value) =>
    Math.round(value),
  );
};
const freeze = (ms: number) =>
  document.getAnimations().forEach((animation) => {
    animation.pause();
    animation.currentTime = ms;
  });
const near = (a: number[], b: number[], slack = 1) => a.forEach((value, i) => expect(Math.abs(value - b[i]!), `${a} ~ ${b}`).toBeLessThanOrEqual(slack));
const rested = async () => {
  await vi.waitFor(() => expect(scenes!.isMoving).toBe(false), { timeout: 4000 });
};
let time = 0;
const send = (target: EventTarget, type: string, y: number, x = 180) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
  });
  Object.defineProperty(event, "timeStamp", { value: (time += 40) });
  target.dispatchEvent(event);
};
const pull = (target: EventTarget, dy: number, release: "pointerup" | "pointercancel" | false = "pointerup") => {
  const from = 200;
  const start = from + Math.sign(dy) * 7;
  send(target, "pointerdown", from);
  for (let i = 0; i <= 5; i++) send(window, "pointermove", start + (dy * i) / 5);
  for (let i = 0; i < 4; i++) send(window, "pointermove", start + dy);
  if (release) send(window, release, start + dy);
};

it("moves also where the browser rounds the duration it gives back (Safari)", () => {
  vi.spyOn(AnimationEffect.prototype, "getTiming").mockReturnValue({ duration: 1 });
  const { root, scenes } = mount();
  scenes.go("big");
  expect(scenes.isMoving).toBe(true);
  expect(root.getAnimations({ subtree: true }).length).toBeGreaterThan(5);
});

describe("scenes", () => {
  it("starts where the old scene was, ends where the new one is, and leaves nothing behind", async () => {
    const { root, scene, item } = mount();
    const small = box(scene("small"));
    const face = box(item("small", "face"));
    scenes!.go("big");
    expect(root.dataset.scene).toBe("big");
    freeze(0);
    near(drawn(root), small);
    near(box(item("big", "face")), face);
    freeze(5000);
    const end = { shape: drawn(root), face: box(item("big", "face")), word: box(item("big", "word")), label: box(item("big", "label")) };
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    near(end.shape, box(scene("big")));
    near(end.face, box(item("big", "face")));
    near(end.word, box(item("big", "word")));
    near(end.label, box(item("big", "label")));
    expect(scene("small").hidden).toBe(true);
    expect(root.querySelector("[data-scenes-shapes]")!.childElementCount).toBe(0);
    expect(root.querySelector("[data-scene-surface]")!.childElementCount).toBe(0);
    expect(root.querySelector<HTMLElement>("[data-scene-part]")!.getAttribute("style") ?? "").toBe("");
    expect(document.getAnimations()).toHaveLength(0);
  });

  it("animates only transform and opacity, and lays out once", () => {
    const { root } = mount();
    scenes!.go("big");
    const properties = new Set(
      document
        .getAnimations()
        .flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
        .flatMap(Object.keys),
    );
    for (const own of ["offset", "computedOffset", "easing", "composite"]) properties.delete(own);
    expect([...properties].sort()).toEqual(["opacity", "transform"]);
    expect(root.dataset.moving).toBe("");
  });

  it("takes over the same thing at once, turns one word into the other, lets new things arrive later", () => {
    const { item } = mount();
    scenes!.go("big");
    freeze(0);
    const opacity = (element: Element) => Number(getComputedStyle(element).opacity);
    expect(opacity(item("big", "face"))).toBe(1);
    expect(opacity(item("small", "face"))).toBe(0);
    expect(opacity(item("small", "word"))).toBe(1);
    expect(opacity(item("big", "word"))).toBe(0);
    freeze(35);
    expect(opacity(item("big", "word"))).toBeGreaterThan(0.05);
    expect(opacity(item("big", "late"))).toBeLessThan(0.02);
    freeze(250);
    expect(opacity(item("big", "late"))).toBeGreaterThan(0.3);
    expect(opacity(item("small", "word"))).toBeLessThan(0.05);
  });

  it("turns one picture into another without the background shining through", () => {
    const image = (color: string) => `<img alt="" src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><rect fill='${color}'/></svg>">`;
    const scene = (name: string, color: string, more = "") =>
      `<div data-scene-name="${name}" ${more} style="width:80px;height:80px"><div data-scene-item="cover" ${at(10, 10, 60)}>${image(color)}</div></div>`;
    const { item } = mount({}, part(scene("small", "red") + scene("big", "blue", "hidden")));
    const opacity = (name: string) => Number(getComputedStyle(item(name, "cover")).opacity);
    for (const [from, to] of [
      ["small", "big"],
      ["big", "small"],
    ] as const) {
      scenes!.go(to);
      for (const ms of [0, 50, 100, 150, 200]) {
        freeze(ms);
        expect(Math.max(opacity(from), opacity(to))).toBeGreaterThan(0.93);
      }
      freeze(5000);
      expect(opacity(from)).toBe(0);
      document.getAnimations().forEach((animation) => animation.finish());
    }
  });

  it("grows a box without stretching what is in it", () => {
    const { item } = mount();
    const from = box(item("small", "end"));
    scenes!.go("big");
    freeze(0);
    const pieces = [...item("small", "end").querySelectorAll("[data-scene-surface] > *")].map((piece) => piece.getBoundingClientRect());
    near([Math.min(...pieces.map((r) => r.left)), Math.max(...pieces.map((r) => r.right))], [from[0]!, from[0]! + from[2]!]);
    freeze(120);
    const matrix = new DOMMatrix(getComputedStyle(item("big", "end")).transform);
    expect(matrix.a).toBeCloseTo(1, 3);
    expect(matrix.d).toBeCloseTo(1, 3);
    // Round corners stay round.
    for (const piece of [...item("small", "end").querySelectorAll("[data-scene-surface] > *")].slice(0, 4)) {
      const { width, height } = piece.getBoundingClientRect();
      expect(width).toBeCloseTo(height, 1);
    }
  });

  it("goes on from what is on screen when it is interrupted", async () => {
    const { root, item } = mount();
    scenes!.go("big");
    await sleep(110);
    freeze(110);
    const before = { shape: drawn(root), face: box(item("big", "face")) };
    scenes!.go("small");
    freeze(0);
    near(drawn(root), before.shape);
    near(box(item("small", "face")), before.face);
    expect(drawn(root)[2]).toBeGreaterThan(125);
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    expect(root.dataset.scene).toBe("small");
  });

  it("splits a second part off and takes it back", async () => {
    const split = () => document.querySelector<HTMLElement>("[data-scene-part] + [data-scene-part] [data-scene-name]")!;
    const { root, scene } = mount({}, FIRST.replaceAll('data-scene-name="small"', 'data-scene-name="small two"') + SECOND);
    const first = box(scene("small"));
    scenes!.go("two");
    freeze(0);
    const group = root.querySelector("[data-scenes-shapes] > :nth-child(2) > div")!;
    const drop = group.firstElementChild!.getBoundingClientRect();
    expect(drop.left).toBeGreaterThanOrEqual(first[0]!);
    expect(drop.right).toBeLessThanOrEqual(first[0]! + first[2]! + 1);
    expect(root.querySelector<HTMLElement>("[data-scenes-shapes] > :nth-child(2)")!.style.filter).toContain("url");
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    expect(box(split())[0]).toBe(box(scene("small"))[0]! + 130);
    scenes!.go("small");
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    expect(getComputedStyle(split().closest("[data-scene-part]")!).display).toBe("none");
    expect(box(scene("small"))).toEqual(first);
  });

  it("follows a finger, opens past the middle, and goes back otherwise", async () => {
    const asked: string[] = [];
    const progress: number[] = [];
    const { root, scene } = mount({ onSceneChange: (name) => void asked.push(name), onProgress: (value) => progress.push(value) });
    pull(scene("small"), 50, false);
    expect(drawn(root)[3]).toBe(90);
    expect(progress.at(-1)).toBeCloseTo(0.5, 2);
    expect(scenes!.scene).toBe("small");
    send(window, "pointermove", 217);
    send(window, "pointermove", 217);
    send(window, "pointermove", 217);
    send(window, "pointermove", 217);
    send(window, "pointerup", 217);
    expect(asked).toEqual([]);
    await rested();
    expect(root.dataset.scene).toBe("small");
    pull(scene("small"), 60);
    expect(asked).toEqual(["big"]);
    await rested();
    expect(root.dataset.scene).toBe("big");
    expect(root.querySelector<HTMLElement>("[data-scene-part]")!.style.getPropertyValue("--scene-progress")).toBe("1.000");
    pull(scene("big"), -60);
    expect(asked).toEqual(["big", "small"]);
    pull(scene("small"), 90, "pointercancel");
    await rested();
    expect(scenes!.scene).toBe("small");
  });

  it("goes back when the app refuses", async () => {
    const { root, scene } = mount({ onSceneChange: () => false });
    pull(scene("small"), 80);
    await rested();
    expect(root.dataset.scene).toBe("small");
    expect(scene("big").hidden).toBe(true);
  });

  it("moves the focus to the counterpart and says the new scene", async () => {
    const { root, item, scene } = mount();
    item("small", "end").focus();
    scenes!.go("big");
    expect(document.activeElement).toBe(item("big", "end"));
    expect(scene("small").inert).toBe(true);
    expect(root.querySelector("[data-scenes-status]")!.textContent).toBe("Big");
    scene("big").querySelector<HTMLElement>("[data-scene-press]")!.focus();
    scenes!.go("small");
    expect(document.activeElement).toBe(scene("small").querySelector("[data-scene-press]"));
  });

  it("springs when the content of a scene changes its size", async () => {
    const { root, scene } = mount();
    await sleep(50);
    scene("small").style.width = "200px";
    await vi.waitFor(() => expect(scenes!.isMoving).toBe(true));
    freeze(0);
    expect(drawn(root)[2]).toBe(120);
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    expect(box(scene("small"))[2]).toBe(200);
  });

  /** A pill in the middle of the page, as wide as its words: icon, a title that changes, a time at the end. */
  const PILL = part(
    `<div data-scene-name="small" style="display:flex;align-items:center;gap:12px;width:max-content;height:40px;padding:0 12px">
      <div data-scene-item="icon" style="position:relative;width:20px;height:20px;background:red"></div>
      <div data-scene-item="title" style="position:relative;white-space:nowrap">Nearby</div>
      <div data-scene-item="left" style="position:relative;white-space:nowrap">25 min</div>
    </div>`,
  );
  const pill = () => {
    const mounted = mount({}, PILL);
    Object.assign(host!.style, { display: "flex", flexDirection: "column", alignItems: "center" });
    mounted.root.style.width = "auto";
    return mounted;
  };

  it("grows from where it was, when it is in the middle of the page and its words change", async () => {
    const { root, scene, item } = pill();
    await sleep(60);
    const before = { shape: box(scene("small")), icon: box(item("small", "icon")), left: box(item("small", "left")) };
    item("small", "title").textContent = "Waiting at your door";
    await vi.waitFor(() => expect(scenes!.isMoving).toBe(true));
    freeze(0);
    near(drawn(root), before.shape);
    near(box(item("small", "icon")), before.icon);
    near(box(item("small", "left")), before.left);
    // Longer words are longer, not bigger.
    expect(box(item("small", "title"))[3]).toBe(20);
    freeze(5000);
    const end = drawn(root);
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    near(end, box(scene("small")));
    expect(root.querySelector<HTMLElement>("[data-scene-part]")!.getAttribute("style") ?? "").toBe("");
  });

  it("does not squeeze words that are a little longer than the last ones", async () => {
    const { item } = pill();
    await sleep(60);
    item("small", "title").textContent = "Near by";
    await vi.waitFor(() => expect(scenes!.isMoving).toBe(true));
    freeze(0);
    expect(new DOMMatrixReadOnly(getComputedStyle(item("small", "title")).transform).a).toBeCloseTo(1, 3);
  });

  it.each(["ltr", "rtl"] as const)("shorter words begin where the last ones began (%s)", async (dir) => {
    const { root, item } = pill();
    root.dir = dir;
    await sleep(60);
    const start = () => {
      const { left, right } = item("small", "title").getBoundingClientRect();
      return dir === "rtl" ? right : left;
    };
    const before = start();
    item("small", "title").textContent = "No";
    await vi.waitFor(() => expect(scenes!.isMoving).toBe(true));
    freeze(0);
    expect(Math.abs(start() - before)).toBeLessThan(1);
  });

  it("goes on from what is on screen when the words change again on the way", async () => {
    const { root, scene, item } = pill();
    await sleep(60);
    const start = box(scene("small"))[2]!;
    item("small", "title").textContent = "Waiting at your door";
    await vi.waitFor(() => expect(scenes!.isMoving).toBe(true));
    freeze(90);
    const halfway = drawn(root);
    expect(halfway[2]).toBeGreaterThan(start + 5);
    const running = new Set(document.getAnimations());
    item("small", "title").textContent = "Home";
    await vi.waitFor(() => expect(document.getAnimations().some((animation) => !running.has(animation))).toBe(true), { timeout: 300 });
    freeze(0);
    near(drawn(root), halfway, 2);
    freeze(5000);
    const end = drawn(root);
    expect(end[2]).toBeLessThan(start);
    document.getAnimations().forEach((animation) => animation.finish());
    await rested();
    near(end, box(scene("small")));
  });

  it("gives a moving scene all of its width, so no line wraps", () => {
    const { root, scene } = mount();
    root.style.width = "360.4px";
    scene("big").style.width = "auto";
    scene("big").innerHTML = '<div data-scene-item="line" style="position:static;width:fit-content">a line that fits its box to the last bit</div>';
    root.style.width = "max-content";
    scenes!.go("big");
    freeze(60);
    expect(scene("big").firstElementChild!.getBoundingClientRect().height).toBeLessThan(21);
    expect(parseFloat(scene("big").style.height)).toBe(140);
  });

  it("right to left: draws the same and never makes the page wider", () => {
    document.documentElement.dir = "rtl";
    try {
      const { root, scene, item } = mount();
      const before = { shape: box(scene("small")), face: box(item("small", "face")) };
      scenes!.go("big");
      for (const ms of [0, 60, 150]) {
        freeze(ms);
        expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
        if (ms) continue;
        near(drawn(root), before.shape);
        near(box(item("big", "face")), before.face);
        const [outer, inner] = [...root.querySelectorAll("[data-scenes-clip]")].map(box);
        near([Math.max(outer![0]!, inner![0]!), Math.min(outer![0]! + outer![2]!, inner![0]! + inner![2]!)], [before.shape[0]!, before.shape[0]! + 120]);
      }
      const end = () => box(item("big", "word"));
      freeze(5000);
      const last = end();
      document.getAnimations().forEach((animation) => animation.finish());
      near(last, end());
    } finally {
      document.documentElement.removeAttribute("dir");
    }
  });

  it("survives an item that is empty for now", () => {
    const { item } = mount({}, FIRST.replace('height:20px;">one', 'height:0;">'));
    scenes!.go("big");
    // The browser drops a keyframe value that is not a number.
    for (const animation of document.getAnimations())
      for (const frame of (animation.effect as KeyframeEffect).getKeyframes()) expect(frame.transform).toBeDefined();
    freeze(5000);
    expect(getComputedStyle(item("big", "word")).opacity).toBe("1");
  });

  it("jumps with reduced motion", () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query) => (query.includes("reduced-motion") ? ({ matches: true } as MediaQueryList) : real(query)));
    const { scene } = mount();
    scenes!.go("big");
    expect(scenes!.isMoving).toBe(false);
    expect(scene("big").hidden).toBe(false);
    expect(document.getAnimations()).toHaveLength(0);
  });

  it("reports nothing on the way to a scene outside of the pull", async () => {
    const progress: number[] = [];
    const { root, scene } = mount(
      { onProgress: (value) => progress.push(value) },
      part(
        `<div data-scene-name="small" style="width:120px;height:40px"></div><div data-scene-name="big" hidden style="width:300px;height:140px"></div><div data-scene-name="call" hidden style="width:200px;height:300px"></div>`,
        `data-scene-pull="small big"`,
      ),
    );
    pull(scene("small"), 60);
    await rested();
    progress.length = 0;
    scenes!.go("call");
    await rested();
    expect(progress).toEqual([]);
    scenes!.go("big");
    await rested();
    pull(scene("big"), -60, false);
    scenes!.go("call");
    progress.length = 0;
    await rested();
    expect(progress).toEqual([]);
    expect(root.querySelector<HTMLElement>("[data-scene-part]")!.style.getPropertyValue("--scene-progress")).toBe("");
  });

  it("says the new name of the scene on show", async () => {
    const { root, scene } = mount();
    scene("big").dataset.sceneLabel = "Hidden";
    scene("small").dataset.sceneLabel = "Next song";
    await sleep(0);
    expect(root.querySelector("[data-scenes-status]")!.textContent).toBe("Next song");
  });
});

describe("scenes that come and go", () => {
  const clipOf = (root: HTMLElement) => root.querySelector<HTMLElement>("[data-scene-part] > * > *")!;
  const make = (html: string): HTMLElement => {
    const box = document.createElement("div");
    box.innerHTML = html;
    return box.firstElementChild as HTMLElement;
  };
  const CALL = `<div data-scene-name="call" data-scene-label="Maya calls" style="width:240px;height:80px">
    <div data-scene-item="face" ${at(16, 16, 48, 48, "background:rgb(250,200,150)")}></div><button data-scene-item="answer" ${at(180, 20, 40, 40)}>Yes</button></div>`;
  const ends = async (root: HTMLElement, width: number, height: number) => {
    await rested();
    const [seen] = [...root.querySelectorAll<HTMLElement>("[data-scene-name]")].filter((each) => !each.hidden);
    expect(box(seen!).slice(2)).toEqual([width, height]);
    expect(root.querySelectorAll("[data-scene-name]:not([hidden])").length).toBe(1);
  };

  it("one that was added after some changes: hidden until it is asked for, then it comes and goes like the others", async () => {
    const { root } = mount();
    scenes!.go("big");
    await rested();
    scenes!.go("small");
    await rested();
    const call = make(CALL);
    clipOf(root).append(call);
    await sleep(0);
    expect(call.hidden).toBe(true);
    scenes!.go("call");
    expect(scenes!.isMoving).toBe(true);
    freeze(0);
    near(drawn(root).slice(2), [120, 40]);
    document.getAnimations().forEach((animation) => animation.play());
    await ends(root, 240, 80);
    expect(root.querySelector("[data-scenes-status]")!.textContent).toBe("Maya calls");
    // What is in it is watched as well.
    call.style.width = "200px";
    await sleep(60);
    expect(scenes!.isMoving).toBe(true);
    await ends(root, 200, 80);
    scenes!.go("small");
    await ends(root, 120, 40);
    expect(call.hidden).toBe(true);
  });

  it("one that arrives a moment after it was asked for", async () => {
    const { root } = mount();
    root.querySelector<HTMLElement>("[data-scene-press]")!.focus();
    scenes!.go("call");
    clipOf(root).append(make(CALL));
    await sleep(0);
    freeze(0);
    near(drawn(root).slice(2), [120, 40]);
    document.getAnimations().forEach((animation) => animation.play());
    await ends(root, 240, 80);
    expect(root.querySelector("[data-scenes-status]")!.textContent).toBe("Maya calls");
    expect(document.activeElement!.textContent).toBe("Yes");
  });

  it("the one on show is taken away: its shape turns into the next one", async () => {
    const { root, scene } = mount();
    scenes!.go("big");
    await rested();
    scene("big").remove();
    scenes!.go("small");
    freeze(0);
    near(drawn(root).slice(2), [300, 140]);
    document.getAnimations().forEach((animation) => animation.play());
    await ends(root, 120, 40);
  });

  it("a new part that can be pulled, and one that has left", async () => {
    const { root } = mount();
    const late = make(
      part(
        `<div data-scene-name="small" style="width:40px;height:40px"></div><div data-scene-name="open" hidden style="width:80px;height:120px"></div>`,
        `data-scene-pull="small open"`,
      ),
    );
    root.insertBefore(late, root.querySelector("[data-scenes-status]"));
    await sleep(0);
    pull(late.querySelector("[data-scene-name]")!, 90);
    await rested();
    expect(scenes!.scene).toBe("open");
    scenes!.go("small");
    await rested();
    late.remove();
    scenes!.go("big");
    await ends(root, 300, 140);
  });
});
