// `@rivetjs/cdk/undo-bar` in Chromium, interrupted: the last moment, two reasons to wait at once, the ring that goes with the clock, an
// app that answers in the middle, and rows that go away while they fade.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachUndoBar, type UndoBarController, type UndoBarOptions } from "../undo-bar/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let bar: UndoBarController | undefined;
afterEach(() => {
  bar?.destroy();
  host?.remove();
  vi.restoreAllMocks();
});

const CSS = `[data-undo-bar]{position:relative;width:320px}[data-undo-skin]{position:absolute;inset:0 0 auto;height:100%}[data-undo-content]{height:60px}
[data-undo-pill]{position:absolute;left:50%;top:0;width:200px;height:44px;visibility:hidden}[data-state=pending]{height:44px}
[data-state=pending] [data-undo-content]{position:absolute;inset:0 0 auto;visibility:hidden}[data-state=pending] [data-undo-pill]{visibility:visible}`;

function mount(options: UndoBarOptions = {}) {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><ul><li><div data-undo-bar><div data-undo-skin></div><div data-undo-content><button data-undo-trigger>Delete</button></div>
<div data-undo-pill><svg width="20" height="20"><circle data-undo-ring cx="10" cy="10" r="8"/></svg><button data-undo-button>Undo</button></div><p data-undo-status></p></div></li><li>Next</li></ul>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-undo-bar]")!;
  const log: string[] = [];
  bar = attachUndoBar(root, {
    duration: 300,
    onUndo: () => log.push("undo"),
    ...options,
    onCommit: () => {
      log.push("commit");
      return options.onCommit?.();
    },
    onStateChange: (state, error) => {
      log.push(state);
      options.onStateChange?.(state, error);
    },
  });
  const ring = root.querySelector("[data-undo-ring]")!;
  return {
    root,
    bar,
    log,
    item: root.parentElement!,
    pill: root.querySelector<HTMLElement>("[data-undo-pill]")!,
    /** How the ring goes, and how far it is, in milliseconds. */
    ring: () => ring.getAnimations()[0]!,
  };
}
const mouse = (target: Element, type: string) => target.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
const hide = (isHidden: boolean) => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(isHidden);
  document.dispatchEvent(new Event("visibilitychange"));
};

describe("undo bar, interrupted", () => {
  it("Undo in the last moment counts; once the bar fades it is too late", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    try {
      const { bar, log } = mount();
      bar.remove();
      vi.advanceTimersByTime(299);
      bar.undo();
      vi.advanceTimersByTime(1000);
      expect(log).toEqual(["pending", "idle", "undo"]);
      bar.remove();
      vi.advanceTimersByTime(300);
      bar.undo();
      expect(log.slice(3)).toEqual(["pending"]);
    } finally {
      vi.useRealTimers();
    }
    await sleep(300);
  });

  it("two reasons to wait: it goes on when both are over, with what was left, and the ring with it", async () => {
    const { bar, log, pill, ring } = mount({ duration: 500 });
    bar.remove();
    await sleep(120);
    mouse(pill, "pointermove");
    hide(true);
    await sleep(500);
    const stopped = Number(ring().currentTime);
    expect(ring().playState).toBe("paused");
    expect(stopped).toBeGreaterThan(50);
    expect(stopped).toBeLessThan(300);
    mouse(pill, "pointerleave");
    expect(ring().playState).toBe("paused");
    await sleep(100);
    expect(log).toEqual(["pending"]);
    hide(false);
    expect(ring().playState).toBe("running");
    await sleep(150);
    expect(log).toEqual(["pending"]);
    await sleep(700);
    expect(log).toEqual(["pending", "gone", "commit"]);
  });

  it("a mouse that only rests where the bar came up stops nothing", async () => {
    const { bar, log, pill } = mount();
    bar.remove();
    mouse(pill, "pointerenter");
    await sleep(900);
    expect(log).toEqual(["pending", "gone", "commit"]);
  });

  it("removed again after Undo: the clock starts anew, and an old reason to wait is forgotten", async () => {
    const { bar, log, pill } = mount();
    bar.remove();
    mouse(pill, "pointermove");
    bar.undo();
    bar.remove();
    await sleep(900);
    expect(log).toEqual(["pending", "idle", "undo", "pending", "gone", "commit"]);
  });

  it("an app that brings the row back when it hears that it is gone still gets the deletion it is owed", async () => {
    const { bar, log, item } = mount({ onStateChange: (state) => state === "gone" && queueMicrotask(() => bar.undo()) });
    bar.remove();
    await sleep(900);
    expect(log).toEqual(["pending", "gone", "commit", "idle"]);
    expect(item.style.display).toBe("");
  });

  it("gone while the bar fades: deleted once", async () => {
    const { bar, log, root } = mount({ duration: 60_000 });
    bar.remove();
    await sleep(60);
    bar.commit();
    await sleep(60);
    expect(log).toEqual(["pending"]);
    bar.destroy();
    root.parentElement!.remove();
    await sleep(400);
    expect(log).toEqual(["pending", "gone", "commit"]);
  });

  it("a failure after the row is out of the page is not shown", async () => {
    let refuse = (_: Error) => {};
    const { bar, log, root } = mount({ duration: 20, onCommit: () => new Promise((_, reject) => (refuse = reject)) });
    bar.remove();
    await sleep(500);
    expect(log).toEqual(["pending", "gone", "commit"]);
    root.remove();
    refuse(new Error("no"));
    await sleep(20);
    expect(log.length).toBe(3);
  });
});
