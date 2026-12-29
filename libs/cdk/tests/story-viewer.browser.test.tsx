// `@rivetjs/cdk/story-viewer` in Chromium: out of the face and back, the clock and what stops it, sides, swipes, keys, focus.
import { afterEach, describe, expect, it } from "vitest";
import { attachStoryViewer, type StoryPlace, type StoryViewerController, type StoryViewerOptions } from "../story-viewer/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let viewer: StoryViewerController | undefined;
afterEach(() => {
  viewer?.destroy();
  host?.remove();
});

const CSS = `[data-story-viewer]{position:fixed;inset:0;pointer-events:none}[data-story-mover],[data-story-frame],[data-story-pages],[data-story-page],[data-story-picture]{position:absolute;inset:0}
[data-story-frame]{overflow:hidden;background:black;touch-action:none}[data-story-picture]{visibility:hidden}[data-story-picture][data-current]{visibility:visible}
[data-story-bar]{display:block;width:50px;height:3px;background:white;transform:scaleX(0)}[data-story-labels]{position:relative}
.face{position:absolute;top:80px;width:64px;height:64px;border-radius:50%;border:0;padding:0}`;
const COUNTS = [2, 1, 2];

function mount(options: Partial<StoryViewerOptions> = {}, dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>${CSS}</style>${COUNTS.map((_, i) => `<button class="face" id="face-${i}" style="left:${30 + i * 90}px"></button>`).join("")}
<div data-story-viewer><div data-story-mover><div data-story-frame tabindex="-1"><div data-story-pages></div><div data-story-labels><button id="shut">Close</button></div></div></div></div>`;
  document.body.append(host);
  const layer = host.querySelector<HTMLElement>("[data-story-viewer]")!;
  const pages = layer.querySelector<HTMLElement>("[data-story-pages]")!;
  const log: string[] = [];
  const draw = (places: StoryPlace[]) => {
    for (const old of [...pages.children]) if (!places.some(({ story }) => old.getAttribute("data-story-page") === String(story))) old.remove();
    for (const { story, item } of places) {
      let page = pages.querySelector<HTMLElement>(`[data-story-page="${story}"]`);
      if (!page) {
        page = document.createElement("div");
        page.setAttribute("data-story-page", String(story));
        page.innerHTML =
          Array.from({ length: COUNTS[story]! }, () => `<div data-story-picture></div>`).join("") +
          `<div data-story-labels>${`<i data-story-bar></i>`.repeat(COUNTS[story]!)}</div>`;
        pages.append(page);
      }
      for (const name of ["picture", "bar"])
        page.querySelectorAll(`[data-story-${name}]`).forEach((each, i) => each.toggleAttribute("data-current", i === item));
    }
  };
  viewer = attachStoryViewer(layer, {
    storyCount: COUNTS.length,
    itemCount: (story) => COUNTS[story]!,
    faceOf: (story) => host!.querySelector<HTMLElement>(`#face-${story}`),
    durationOf: () => 400,
    ...options,
    onMove(place) {
      log.push(`${place.story}.${place.item}`);
      draw([place]);
    },
    onNeighbour: (story) => draw(story === undefined ? [viewer!.place] : [viewer!.place, { story, item: 0 }]),
    onSeen: (story) => log.push(`seen ${story}`),
    onClose: () => log.push("close"),
    onClosed: () => log.push("closed"),
  });
  const frame = layer.querySelector<HTMLElement>("[data-story-frame]")!;
  return { layer, frame, pages, log, face: (i: number) => host!.querySelector<HTMLElement>(`#face-${i}`)! };
}
const LONG = { durationOf: () => 60_000 };
const send = (target: EventTarget, type: string, x: number, y: number): void => {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 5,
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: x,
      clientY: y,
      pointerType: "touch",
    }),
  );
};
const tap = async (frame: HTMLElement, share: number) => {
  const { left, width, top, height } = frame.getBoundingClientRect();
  send(frame, "pointerdown", left + width * share, top + height / 2);
  await sleep(30);
  send(window, "pointerup", left + width * share, top + height / 2);
};
async function pull(frame: HTMLElement, dx: number, dy: number, wait = 12) {
  const { left, width, top, height } = frame.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 3];
  send(frame, "pointerdown", x, y);
  for (let i = 1; i <= 10; i++) {
    send(window, "pointermove", x + (dx * i) / 10, y + (dy * i) / 10);
    await sleep(wait);
  }
  return () => send(window, "pointerup", x + dx, y + dy);
}
const press = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

describe("story viewer", () => {
  it("closes with Escape under a finger that pulls, and the finger changes nothing any more", async () => {
    const { frame, layer, log } = mount(LONG);
    const mover = layer.querySelector("[data-story-mover]")!;
    viewer!.open(1);
    await sleep(900);
    const lift = await pull(frame, 0, 60);
    press("Escape");
    const top = mover.getBoundingClientRect().top;
    send(window, "pointermove", 200, 500);
    expect(Math.abs(mover.getBoundingClientRect().top - top)).toBeLessThan(20);
    lift();
    await sleep(900);
    expect(log.filter((each) => each === "close")).toHaveLength(1);
    expect(log.filter((each) => each === "closed")).toHaveLength(1);
  });

  it.each([
    ["as wide as the window", ""],
    ["in the middle of a wide window", "left:auto;right:20px;width:150px;top:40px;bottom:30px"],
  ])("a frame %s comes out of the face as a circle, goes back into it, and the focus too", async (_, place) => {
    const { layer, frame, face, log } = mount(LONG);
    layer.querySelector<HTMLElement>("[data-story-mover]")!.style.cssText = place;
    face(1).focus();
    viewer!.open(1);

    // The four boxes around the pages, each cutting with one corner.
    const boxes: DOMRect[] = [];
    for (let each = frame.firstElementChild!; !each.hasAttribute("data-story-pages"); each = each.firstElementChild!) {
      if (getComputedStyle(each).overflow !== "clip") continue;
      expect(getComputedStyle(each).borderTopLeftRadius).toBe("32px");
      boxes.push(each.getBoundingClientRect());
    }
    const cut = [
      Math.max(...boxes.map(({ top }) => top)),
      Math.min(...boxes.map(({ right }) => right)),
      Math.min(...boxes.map(({ bottom }) => bottom)),
      Math.max(...boxes.map(({ left }) => left)),
    ];
    const box = face(1).getBoundingClientRect();
    [box.top, box.right, box.bottom, box.left].forEach((edge, i) => expect(Math.abs(cut[i]! - edge)).toBeLessThan(0.6));
    expect(frame.getAnimations({ subtree: true }).flatMap((each) => (each.effect as KeyframeEffect).getKeyframes().filter((step) => step.clipPath))).toEqual(
      [],
    );
    expect(document.activeElement).toBe(frame);
    expect(face(1).inert || face(1).closest("[inert]") !== null).toBe(true);
    await sleep(900);
    expect(getComputedStyle(frame.firstElementChild!).display).toBe("contents");
    press("Escape");
    expect(document.activeElement).toBe(face(1));
    await sleep(900);
    expect(log).toEqual(["1.0", "seen 1", "close", "closed"]);
  });

  it("Chromium paints the page behind the round corners: the frame is never quite opaque while it is cut", async () => {
    const { frame } = mount(LONG);
    viewer!.open(1);
    // An opaque picture counts as covering its whole box there, and the page behind a round corner is left out.
    const flight = frame.getAnimations()[0]!;
    flight.pause();
    const seen = [0.3, 0.5, 0.8].map((share) => {
      flight.currentTime = Number(flight.effect!.getComputedTiming().duration) * share;
      return Number(getComputedStyle(frame).opacity);
    });
    for (const opacity of seen) {
      expect(opacity).toBeGreaterThan(0.99);
      expect(opacity).toBeLessThan(1);
    }
    flight.finish();
    expect(Number(getComputedStyle(frame).opacity)).toBe(1);
  });
  it("goes on by itself, through everyone, and closes", async () => {
    const { log } = mount({ durationOf: () => 120 });
    viewer!.open(1);
    await sleep(4000);
    expect(log).toEqual(["1.0", "seen 1", "2.0", "2.1", "seen 2", "close", "closed"]);
  });

  it("waits while it is paused and while a finger rests, and the rest of the time is left", async () => {
    const { frame, log } = mount();
    viewer!.open(0);
    await sleep(200);
    viewer!.setPaused(true);
    await sleep(700);
    expect(log).toEqual(["0.0"]);
    viewer!.setPaused(false);
    await sleep(60);
    const { left, width, top, height } = frame.getBoundingClientRect();
    send(frame, "pointerdown", left + width * 0.8, top + height / 2);
    await sleep(700);
    expect(frame.hasAttribute("data-held")).toBe(true);
    send(window, "pointerup", left + width * 0.8, top + height / 2);
    // A long look is not a tap.
    expect(log).toEqual(["0.0"]);
    expect(frame.hasAttribute("data-held")).toBe(false);
    await sleep(350);
    expect(log).toEqual(["0.0", "0.1"]);
  });

  it("the right side goes on, the left side back; mirrored in a page that reads from the right", async () => {
    let { frame, log } = mount(LONG);
    viewer!.open(0);
    await tap(frame, 0.8);
    await tap(frame, 0.1);
    expect(log).toEqual(["0.0", "0.1", "0.0"]);
    viewer!.destroy();
    host!.remove();
    ({ frame, log } = mount(LONG, "rtl"));
    viewer!.open(0);
    await tap(frame, 0.1);
    await tap(frame, 0.9);
    press("ArrowLeft");
    expect(log).toEqual(["0.0", "0.1", "0.0", "0.1"]);
  });

  it("a person follows the finger aside: far enough is the next one, a little goes back", async () => {
    const { frame, pages, log } = mount(LONG);
    viewer!.open(0);
    await sleep(500);
    const { width } = frame.getBoundingClientRect();
    let up = await pull(frame, -width * 0.12, 0, 30);
    expect(pages.children).toHaveLength(2);
    expect(pages.querySelector('[data-story-page="1"]')!.getBoundingClientRect().left).toBeCloseTo(width * 0.88, -1.5);
    await sleep(120);
    up();
    await sleep(800);
    expect(pages.children).toHaveLength(1);
    expect(viewer!.place).toEqual({ story: 0, item: 0 });
    up = await pull(frame, -width * 0.5, 0);
    up();
    await sleep(900);
    expect(viewer!.place).toEqual({ story: 1, item: 0 });
    expect(pages.querySelector<HTMLElement>('[data-story-page="1"]')!.getBoundingClientRect().left).toBeCloseTo(0, 0);
    expect(log).toEqual(["0.0", "seen 0", "1.0"]);
  });

  it("there is nobody before the first one", async () => {
    const { frame, pages } = mount(LONG);
    viewer!.open(0);
    const up = await pull(frame, 200, 0);
    expect(pages.children).toHaveLength(1);
    up();
    await sleep(100);
    expect(viewer!.isOpen).toBe(true);
  });

  it("pulled down it closes, a little and it stays", async () => {
    const { frame, log } = mount(LONG);
    viewer!.open(0);
    await sleep(400);
    let up = await pull(frame, 0, 40, 30);
    await sleep(120);
    up();
    await sleep(500);
    expect(viewer!.isOpen).toBe(true);
    up = await pull(frame, 0, 200);
    up();
    expect(viewer!.isOpen).toBe(false);
    await sleep(1000);
    expect(log.at(-1)).toBe("closed");
  });

  it("dragged aside while it springs back from a pull, it still gets back to its place", async () => {
    const { frame } = mount(LONG);
    viewer!.open(0);
    await sleep(900);
    const { top, width } = frame.getBoundingClientRect();
    (await pull(frame, 0, 70))();
    await sleep(30);
    expect(frame.getBoundingClientRect().top - top).toBeGreaterThan(15);
    (await pull(frame, 30, 0, 4))();
    await sleep(900);
    expect(viewer!.isOpen).toBe(true);
    const rest = frame.getBoundingClientRect();
    expect([rest.top, rest.width]).toEqual([top, width]);
  });

  // Let go after the next person has come, and before.
  it.each([true, false])("pulled down while the next person comes, it goes back into the face of that one (there: %s)", async (isThere) => {
    const { frame, pages, log, face } = mount(LONG);
    viewer!.open(0);
    await sleep(500);
    viewer!.step(1);
    viewer!.step(1);
    await sleep(60);
    const up = await pull(frame, 0, 200, 4);
    expect(pages.children).toHaveLength(2);
    for (let i = 0; isThere && i < 40 && pages.children.length > 1; i++) await sleep(50);
    expect(pages.children).toHaveLength(isThere ? 1 : 2);
    up();
    expect(document.activeElement).toBe(face(1));
    await sleep(900);
    expect(log).toEqual(["0.0", "0.1", "seen 0", "1.0", "seen 1", "close", "closed"]);
  });

  it("opened again on its way back it turns around", async () => {
    const { log } = mount(LONG);
    viewer!.open(0);
    await sleep(500);
    viewer!.close();
    await sleep(80);
    viewer!.open(0);
    await sleep(900);
    expect(viewer!.isOpen).toBe(true);
    expect(log).not.toContain("closed");
  });

  it("the clock stands while somebody types, arrows and space stay in the field, and a tap beside it only leaves it", async () => {
    const { frame, pages, log } = mount();
    viewer!.open(0);
    await sleep(100);
    pages.querySelector("[data-story-labels]")!.insertAdjacentHTML("beforeend", `<input id="reply">`);
    const field = host!.querySelector<HTMLInputElement>("#reply")!;
    field.focus();
    await sleep(700);
    press("ArrowRight");
    press(" ");
    expect(log).toEqual(["0.0"]);
    expect(viewer!.isPaused).toBe(false);
    await tap(frame, 0.8);
    expect(log).toEqual(["0.0"]);
    expect(document.activeElement).toBe(frame);
    await sleep(500);
    expect(log).toEqual(["0.0", "0.1"]);
  });

  it("a field that goes with its picture does not hold the clock", async () => {
    const { pages, log } = mount();
    viewer!.open(0);
    const labels = pages.querySelector("[data-story-labels]")!;
    labels.insertAdjacentHTML("beforeend", `<input id="reply">`);
    host!.querySelector<HTMLInputElement>("#reply")!.focus();
    host!.querySelector("#reply")!.remove();
    viewer!.step(1);
    await sleep(1100);
    expect(log.slice(0, 3)).toEqual(["0.0", "0.1", "seen 0"]);
  });

  it("goes on without bars", async () => {
    const { pages, log } = mount();
    viewer!.open(1);
    for (const bar of pages.querySelectorAll("[data-story-bar]")) bar.remove();
    await sleep(1100);
    expect(log.slice(0, 2)).toEqual(["1.0", "seen 1"]);
  });

  it("asked for another person while it is open, it goes to that one", async () => {
    const { log } = mount(LONG);
    viewer!.open(0);
    await sleep(400);
    viewer!.open(2);
    await sleep(900);
    expect(viewer!.place).toEqual({ story: 2, item: 0 });
    expect(log).toEqual(["0.0", "seen 0", "2.0"]);
  });

  it("opened without a face it gives the focus back to what had it", async () => {
    const { face } = mount({ ...LONG, faceOf: () => undefined });
    face(2).focus();
    viewer!.open(0);
    await sleep(100);
    press("Escape");
    expect(document.activeElement).toBe(face(2));
  });

  it("quick presses do not get lost between two people", async () => {
    mount(LONG);
    viewer!.open(0);
    for (let i = 0; i < 4; i++) {
      viewer!.step(1);
      await sleep(40);
    }
    await sleep(900);
    expect(viewer!.place).toEqual({ story: 2, item: 1 });
  });
});
