// `@rivetjs/cdk/camera-tile` in Chromium: looking back with a finger, stops, the way to live, the lid, and the button to talk.
import { afterEach, describe, expect, it } from "vitest";
import { attachCameraTile, cameraMarks, cameraMotion, type CameraTileOptions } from "../camera-tile/index.tsx";

const HOUR = 3_600_000;
const NOW = 100 * HOUR;
const EVENTS = [
  { at: NOW - 12 * HOUR, text: "A fox", box: { x: 0.6, y: 0.4, width: 0.2, height: 0.4 } },
  { at: NOW - 6 * HOUR, text: "The post" },
];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 4000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await sleep(5);
  }
};
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

function mount(more: Partial<CameraTileOptions> = {}) {
  host = document.createElement("div");
  const marks = cameraMarks(cameraMotion(undefined, EVENTS, NOW - 24 * HOUR, NOW)).map(({ height }) => height);
  host.innerHTML = `<style>
    [data-camera-tile]{width:240px}
    [data-camera-view]{position:relative;height:180px;overflow:hidden;touch-action:pan-y}
    [data-camera-picture],[data-camera-lid]{position:absolute;inset:0;transform-origin:0 0}
    [data-camera-frame],[data-camera-tag],[data-camera-caption]{position:absolute}
    [data-camera-track]{position:relative;height:56px;touch-action:pan-y}
    [data-camera-marks]{display:flex}[data-camera-marks]>i{flex:1}
    [data-camera-needle]{position:absolute;inset:0}
    input{position:absolute;inset:0;pointer-events:none;opacity:0}
    button{width:100px;height:48px}
  </style><div data-camera-tile>
    <div data-camera-view><div data-camera-picture><b>picture</b><span data-camera-frame></span></div>
      <div data-camera-cover-hides><span data-camera-tag>Live</span><span data-camera-caption data-camera-caption-text></span></div>
      <div data-camera-lid style="visibility:hidden"></div></div>
    <div data-camera-track><span data-camera-marks>${marks.map(() => "<i></i>").join("")}</span><span data-camera-needle></span><input data-camera-input type="range" min="0" max="96" value="96"></div>
    <button data-camera-talk><span data-camera-bars>${"<i></i>".repeat(20)}</span></button><button data-camera-cover></button></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-camera-tile]")!;
  const seen = { seek: [] as (number | null)[], end: [] as (number | null)[], talk: [] as string[] };
  const options: { -readonly [K in keyof CameraTileOptions]: CameraTileOptions[K] } = {
    now: NOW,
    span: 24 * HOUR,
    events: EVENTS,
    marks,
    words: (at, event) => ({ tag: ((NOW - at) / HOUR).toFixed(1), text: event?.text ?? "nothing" }),
    rest: () => ({ tag: "Live", text: "Live" }),
    onSeek: (at) => seen.seek.push(at),
    onSeekEnd: (at) => seen.end.push(at),
    onTalk: (what) => seen.talk.push(what),
    ...more,
  };
  const tile = attachCameraTile(root, options);
  detach = tile.destroy;
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-camera-${name}]`)!;
  root.addEventListener("pointerdown", (event) => tile.press(event));
  root.addEventListener("keydown", (event) => tile.key(event));
  const input = root.querySelector("input")!;
  input.addEventListener("input", () => tile.input());
  const fire = (target: Element, type: string, x: number, y = 0) => {
    const box = target.getBoundingClientRect();
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX: box.left + x,
        clientY: box.top + 20 + y,
        pointerType: "touch",
      }),
    );
  };
  /** Slow enough to have no speed at the end. */
  const drag = async (target: Element, from: number, to: number, isLetGo = true) => {
    fire(target, "pointerdown", from);
    for (let i = 1; i <= 6; i++) {
      fire(target, "pointermove", from + ((to - from) * i) / 6);
      await sleep(16);
    }
    await sleep(120);
    fire(target, "pointermove", to);
    if (isLetGo) fire(target, "pointerup", to);
  };
  const key = (target: Element, name: string, type = "keydown") =>
    target.dispatchEvent(new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }));
  return { root, tile, options, part, input, seen, fire, drag, key };
}

describe("camera tile", () => {
  it("goes back with the finger, stops at an event and tells its moment exactly", async () => {
    const { root, part, drag, fire, seen, input } = mount();
    // 240 px are 24 hours. The first ten pixels only tell a drag from a tap: this ends two pixels short of the post.
    await drag(part("view"), 120, 52, false);
    expect(root.hasAttribute("data-away")).toBe(true);
    expect(seen.seek.at(-1)).toBe(EVENTS[1]!.at);
    expect(part("tag").textContent).toBe("6.0");
    expect(part("caption").textContent).toBe("The post");
    expect(part("caption").hasAttribute("data-shown")).toBe(true);
    expect(seen.end).toEqual([]);
    fire(part("view"), "pointerup", 52);
    await sleep(700);
    expect(seen.end).toEqual([EVENTS[1]!.at]);
    expect(input.getAttribute("aria-valuetext")).toBe("The post");
    // Every moment on the way was one of the track.
    expect(seen.seek.every((at) => at !== null && at <= NOW)).toBe(true);
  });

  it("the picture leans in to where it happened, and out again", async () => {
    const { part, key, input } = mount();
    input.focus();
    key(input, "PageDown");
    key(input, "PageDown");
    await sleep(900);
    expect(new DOMMatrix(getComputedStyle(part("picture")).transform).a).toBeCloseTo(1.45, 1);
    expect(Number(getComputedStyle(part("frame")).opacity)).toBeCloseTo(1, 1);
    key(input, "Escape");
    await sleep(900);
    expect(new DOMMatrix(getComputedStyle(part("picture")).transform).a).toBeCloseTo(1, 2);
  });

  it("arrow keys leave an event they stand at", async () => {
    const events = [{ at: NOW - 1.3 * HOUR, text: "A cat" }];
    const { root, part, key, input } = mount({ events });
    input.focus();
    key(input, "PageDown");
    await sleep(700);
    expect(part("tag").textContent).toBe("1.3");
    for (let i = 0; i < 2; i++) {
      // As the browser does it for an arrow key.
      input.stepDown();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await sleep(700);
    }
    expect(Number(part("tag").textContent)).toBeGreaterThan(1.6);
    expect(part("caption").hasAttribute("data-shown")).toBe(false);
    key(input, "End");
    expect(root.hasAttribute("data-away")).toBe(false);
  });

  it("an arrow key leaves live, and an event of a moment ago can be reached", async () => {
    const { tile, options, part, key, input } = mount({ events: [{ at: NOW - 0.1 * HOUR, text: "The bell" }] });
    key(input, "PageDown");
    await sleep(700);
    expect(part("caption").textContent).toBe("The bell");
    key(input, "End");
    options.events = [];
    tile.refresh();
    input.stepDown();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(700);
    expect(part("tag").textContent).toBe("0.3");
    input.stepUp();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(700);
    expect(part("tag").textContent).toBe("Live");
  });

  it("let go near the end it is live again, once", async () => {
    const { root, part, drag, seen } = mount();
    await drag(part("track"), 200, 150);
    await sleep(700);
    await drag(part("track"), 100, 149);
    await sleep(900);
    expect(root.hasAttribute("data-away")).toBe(false);
    expect(seen.seek.filter((at) => at === null)).toHaveLength(1);
    expect(seen.end.at(-1)).toBeNull();
    expect(part("tag").textContent).toBe("Live");
  });

  it("a tap on the track goes there, a tap on the picture is the app's", async () => {
    const { root, part, fire, seen } = mount();
    for (const type of ["pointerdown", "pointerup"]) fire(part("view"), type, 60);
    await sleep(50);
    expect(root.hasAttribute("data-away")).toBe(false);
    for (const type of ["pointerdown", "pointerup"]) fire(part("track"), type, 30);
    await sleep(900);
    expect((NOW - seen.end.at(-1)!) / HOUR).toBeCloseTo(21, 0);
  });

  it("a moment the app sets is shown and not told back", async () => {
    const { root, tile, options, part, seen } = mount({ at: null });
    options.at = EVENTS[0]!.at;
    tile.refresh();
    await sleep(900);
    expect(root.hasAttribute("data-away")).toBe(true);
    expect(part("tag").textContent).toBe("12.0");
    expect(seen.seek).toEqual([]);
    expect(seen.end).toEqual([]);
  });

  it("asked is a lid before a picture that is still there; covered hides it, and uncovered shows it before the lid is gone", async () => {
    const { tile, options, part, drag, root } = mount();
    options.isLidDown = true;
    tile.refresh();
    await sleep(900);
    expect(getComputedStyle(part("lid")).visibility).toBe("visible");
    expect(getComputedStyle(part("picture")).visibility).toBe("visible");
    options.isCovered = true;
    tile.refresh();
    expect(part("picture").inert).toBe(true);
    expect(getComputedStyle(part("picture")).visibility).toBe("hidden");
    expect(getComputedStyle(part("tag")).visibility).toBe("hidden");
    // Nothing to look back at.
    await drag(part("track"), 200, 100);
    expect(root.hasAttribute("data-away")).toBe(false);
    options.isCovered = options.isLidDown = false;
    tile.refresh();
    expect(getComputedStyle(part("picture")).visibility).toBe("visible");
    expect(getComputedStyle(part("lid")).visibility).toBe("visible");
    await sleep(900);
    expect(getComputedStyle(part("lid")).visibility).toBe("hidden");
    expect(part("picture").inert).toBe(false);
  });

  it("covered and uncovered at once ends open", async () => {
    const { tile, options, part } = mount();
    options.isCovered = options.isLidDown = true;
    tile.refresh();
    await sleep(80);
    options.isCovered = options.isLidDown = false;
    tile.refresh();
    await sleep(900);
    expect(getComputedStyle(part("picture")).visibility).toBe("visible");
    expect(getComputedStyle(part("lid")).visibility).toBe("hidden");
  });

  it("talks while it is held, says when it was too short, and stops with the key", async () => {
    const { part, fire, seen, key, root } = mount({ level: () => 1 });
    const talk = part("talk");
    for (const type of ["pointerdown", "pointerup"]) fire(talk, type, 30);
    expect(seen.talk).toEqual(["short"]);
    fire(talk, "pointerdown", 30);
    await sleep(500);
    expect(seen.talk).toEqual(["short", "start"]);
    expect(new DOMMatrix(getComputedStyle(part("bars").children[9]!).transform).d).toBeGreaterThan(0.3);
    fire(talk, "pointerup", 30);
    expect(seen.talk).toEqual(["short", "start", "stop"]);
    talk.focus();
    key(talk, " ");
    await sleep(200);
    key(talk, " ", "keyup");
    expect(seen.talk.slice(3)).toEqual(["start", "stop"]);
    expect(root.hasAttribute("data-away")).toBe(false);
  });

  it.each(["disabled", "aria-disabled"])("a button to talk that is off (%s) opens no microphone, with a finger or a key", async (off) => {
    const { part, fire, key, seen } = mount();
    const talk = part("talk");
    talk.setAttribute(off, "true");
    fire(talk, "pointerdown", 30);
    await sleep(400);
    fire(talk, "pointerup", 30);
    key(talk, " ");
    await sleep(400);
    key(talk, " ", "keyup");
    expect(seen.talk).toEqual([]);
  });

  it("under a finger the words change in place: no node is made", async () => {
    const { part, drag } = mount();
    const node = part("tag").firstChild;
    await drag(part("track"), 200, 150, false);
    const made: MutationRecord[] = [];
    const watch = new MutationObserver((records) => made.push(...records));
    watch.observe(host!, { childList: true, subtree: true });
    for (const x of [148, 146, 144]) {
      part("track").dispatchEvent(
        new PointerEvent("pointermove", {
          pointerId: 1,
          isPrimary: true,
          bubbles: true,
          buttons: 1,
          clientX: part("track").getBoundingClientRect().left + x,
          clientY: 20,
        }),
      );
      await sleep(16);
    }
    watch.disconnect();
    expect(made).toEqual([]);
    expect(node?.nodeType).toBe(3);
  });

  it("finds parts that come later, and works without those that go", async () => {
    const { root, tile, part, seen, drag, key } = mount();
    const track = part("track");
    const next = track.cloneNode(true) as HTMLElement;
    track.replaceWith(next);
    part("tag").remove();
    await drag(next, 200, 140);
    await until(() => seen.end.length === 1);
    expect(part("needle").style.transform).not.toBe("");
    expect(next.querySelector("input")!.value).not.toBe("96");
    const talk = part("talk");
    const other = talk.cloneNode(true) as HTMLElement;
    talk.replaceWith(other);
    key(other, " ");
    key(other, " ", "keyup");
    expect(seen.talk).toEqual(["start", "stop"]);
    next.remove();
    await drag(part("view"), 200, 140);
    expect(root.hasAttribute("data-held")).toBe(false);
    tile.refresh();
  });

  it("tells what is seen, also what the app did, and goes to a moment without taking the focus", async () => {
    const views: string[] = [];
    const { tile, options, input, seen } = mount({
      onView: ({ at, event }) => views.push(`${at === null ? "live" : ((NOW - at) / HOUR).toFixed(0)} ${event?.text ?? ""}`),
    });
    tile.seek(EVENTS[1]!.at);
    await until(() => seen.end.length === 1);
    expect(seen.end).toEqual([EVENTS[1]!.at]);
    expect(views.at(-1)).toBe("6 The post");
    options.at = EVENTS[0]!.at;
    tile.refresh();
    await until(() => views.at(-1) === "12 A fox");
    tile.seek(null);
    expect(views.at(-1)).toBe("live ");
    expect(seen.end).toEqual([EVENTS[1]!.at, null]);
    expect(document.activeElement).not.toBe(input);
  });

  it("the thumbnail stands over the needle and never past an end", async () => {
    const { tile, part, seen } = mount();
    const track = part("track");
    track.style.containerType = "inline-size";
    track.insertAdjacentHTML("beforeend", '<div data-camera-thumbnail style="position:absolute;left:0;width:60px;height:20px"></div>');
    const middle = () => {
      const [box, line] = [part("thumbnail").getBoundingClientRect(), track.getBoundingClientRect()];
      return Math.round(box.left + box.width / 2 - line.left);
    };
    for (const [share, x] of [
      [0.5, 120],
      [0.02, 30],
      [0.97, 210],
    ] as const) {
      seen.end.length = 0;
      tile.seek(NOW - (1 - share) * 24 * HOUR);
      await until(() => seen.end.length === 1);
      expect(Math.abs(middle() - x)).toBeLessThanOrEqual(1);
    }
  });
});
