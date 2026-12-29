// `@rivetjs/cdk/undo-bar` in Chromium: fold and unfold, the clock and what stops it, exactly one commit, focus, a failed deletion.
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { attachUndoBar, type UndoBarController, type UndoBarOptions } from "../undo-bar/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let bars: UndoBarController[] = [];
afterEach(async () => {
  for (const bar of bars) bar.destroy();
  bars = [];
  host?.remove();
  await userEvent.unhover(document.body);
});

const CSS = `
ul { margin: 0; padding: 0; width: 320px; list-style: none }
li { margin-bottom: 8px }
p { margin: 0 }
[data-undo-bar] { position: relative; isolation: isolate }
[data-undo-skin] { position: absolute; inset: 0 0 auto; height: 100%; z-index: -1; border-radius: 18px; background: #ddd }
[data-undo-content] { height: 60px }
[data-undo-pill] { position: absolute; left: 50%; top: 0; width: 200px; height: 44px; transform: translateX(-50%); visibility: hidden }
[data-state=pending] { height: 44px }
[data-state=pending] [data-undo-content] { position: absolute; inset: 0 0 auto; visibility: hidden }
[data-state=pending] [data-undo-pill] { visibility: visible }`;

function mount(options: UndoBarOptions = {}, count = 3) {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><ul>${Array.from(
    { length: count },
    (_, i) => `<li><div data-undo-bar><div data-undo-skin></div><div data-undo-content>Row ${i} <button data-undo-trigger>Delete</button></div>
<div data-undo-pill><svg width="20" height="20"><circle data-undo-ring cx="10" cy="10" r="8"/></svg><button data-undo-button>Undo</button></div><p data-undo-status role="status"></p></div></li>`,
  ).join("")}</ul>`;
  document.body.append(host);
  const log: string[] = [];
  const rows = [...host.querySelectorAll<HTMLElement>("[data-undo-bar]")];
  bars = rows.map((row, i) =>
    attachUndoBar(row, {
      duration: 300,
      ...options,
      onCommit: () => {
        log.push(`commit ${i}`);
        return options.onCommit?.();
      },
      onUndo: () => log.push(`undo ${i}`),
      onStateChange: (state) => log.push(`${state} ${i}`),
    }),
  );
  rows.forEach((row, i) => {
    row.querySelector("[data-undo-trigger]")!.addEventListener("click", () => bars[i]!.remove());
    row.querySelector("[data-undo-button]")!.addEventListener("click", () => bars[i]!.undo());
  });
  const part = (i: number, name: string) => rows[i]!.querySelector<HTMLElement>(`[data-undo-${name}]`)!;
  return { log, rows, part, top: (i: number) => rows[i]!.getBoundingClientRect().top };
}

describe("undo bar", () => {
  it("folds to the bar, the rows below slide up from where they were, then the row goes and is deleted", async () => {
    const { log, rows, part, top } = mount();
    const [first, before] = [top(0), top(1)];
    bars[0]!.remove();
    expect(rows[0]!.dataset.state).toBe("pending");
    // Nothing jumps in the first frame.
    expect(Math.abs(top(1) - before)).toBeLessThan(3);
    await sleep(250);
    expect(getComputedStyle(part(0, "content")).visibility).toBe("hidden");
    expect(getComputedStyle(part(0, "pill")).visibility).toBe("visible");
    await sleep(450);
    expect(log).toEqual(["pending 0", "gone 0", "commit 0"]);
    expect(rows[0]!.offsetHeight).toBe(0);
    await sleep(500);
    expect(top(1)).toBeCloseTo(first, 0);
  });

  it("at rest the skin has the shape of the bar, and none of its own after the way back", async () => {
    const { part, rows } = mount({ duration: Infinity });
    bars[0]!.remove();
    await sleep(700);
    expect(part(0, "skin").style.clipPath).toContain("round 22px");
    expect(rows[0]!.hasAttribute("data-timeless")).toBe(true);
    bars[0]!.undo();
    await sleep(700);
    expect(part(0, "skin").style.clipPath).toBe("");
    expect(part(0, "skin").offsetHeight).toBe(60);
  });

  it("taken back: no commit, ever", async () => {
    const { log } = mount();
    bars[0]!.remove();
    await sleep(100);
    bars[0]!.undo();
    await sleep(700);
    bars[0]!.destroy();
    expect(log).toEqual(["pending 0", "idle 0", "undo 0"]);
  });

  it("several rows, each with a clock of its own", async () => {
    const { log } = mount();
    bars[0]!.remove();
    await sleep(120);
    bars[1]!.remove();
    bars[0]!.undo();
    bars[2]!.remove();
    await sleep(800);
    expect(log.filter((entry) => entry.startsWith("commit"))).toEqual(["commit 1", "commit 2"]);
  });

  it("a mouse on the bar stops the clock, and it goes on with what was left", async () => {
    const { log, part } = mount({ duration: 400 });
    bars[0]!.remove();
    await userEvent.hover(part(0, "pill"));
    await sleep(700);
    expect(log).toEqual(["pending 0"]);
    await userEvent.unhover(part(0, "pill"));
    await sleep(900);
    expect(log).toContain("commit 0");
  });

  it("keyboard: focus goes to Undo and stops the clock, comes back to the trigger; a gone row hands it to the next", async () => {
    const { log, part } = mount();
    part(0, "trigger").focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(part(0, "button"));
    await sleep(600);
    expect(log).toEqual(["pending 0"]);
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(part(0, "trigger"));
    await userEvent.keyboard("{Enter}");
    bars[0]!.commit();
    await sleep(400);
    expect(document.activeElement).toBe(part(1, "trigger"));
    expect(log.at(-1)).toBe("commit 0");
  });

  it("the page goes away while it waits: deleted once, at once; the same when the row is taken out", async () => {
    const { log } = mount();
    bars[0]!.remove();
    window.dispatchEvent(new Event("pagehide"));
    expect(log.filter((entry) => entry === "commit 0").length).toBe(1);
    bars[1]!.remove();
    bars[1]!.destroy();
    expect(log.filter((entry) => entry === "commit 1").length).toBe(1);
    await sleep(700);
    window.dispatchEvent(new Event("pagehide"));
    expect(log.filter((entry) => entry.startsWith("commit"))).toEqual(["commit 0", "commit 1"]);
  });

  it("a failed deletion brings the row back and says so once", async () => {
    const { log, rows, part } = mount({ onCommit: () => Promise.reject(new Error("offline")), errorMessage: "Still here", announcement: "Row deleted" });
    bars[0]!.remove();
    expect(part(0, "status").textContent).toBe("Row deleted");
    await sleep(1200);
    expect(log).toEqual(["pending 0", "gone 0", "commit 0", "failed 0"]);
    expect(rows[0]!.offsetHeight).toBeGreaterThanOrEqual(60);
    expect(part(0, "status").textContent).toBe("Still here");
    bars[0]!.remove();
    expect(part(0, "status").textContent).toBe("Row deleted");
  });

  it("put back while it folds: goes on from where it is", async () => {
    const { part, rows } = mount();
    const clip = () => Number(/inset\(0px ([\d.]+)px/.exec(getComputedStyle(part(0, "skin")).clipPath)?.[1] ?? 0);
    bars[0]!.remove();
    await sleep(90);
    const half = clip();
    expect(half).toBeGreaterThan(5);
    bars[0]!.undo();
    // At most two pictures further.
    expect(Math.abs(clip() - half)).toBeLessThan(28);
    await sleep(700);
    expect(rows[0]!.offsetHeight).toBe(60);
    // A row that is gone can be shown again.
    bars[1]!.remove();
    await sleep(900);
    expect(rows[1]!.offsetHeight).toBe(0);
    bars[1]!.undo();
    expect(rows[1]!.offsetHeight).toBe(60);
  });

  it("commit() before the time is over deletes once", async () => {
    const { log } = mount({ duration: 60_000 });
    bars[0]!.remove();
    await sleep(100);
    bars[0]!.commit();
    bars[0]!.commit();
    await sleep(500);
    expect(log).toEqual(["pending 0", "gone 0", "commit 0"]);
  });

  it("the skin follows a bar that gets wider while it waits, on its way and at rest", async () => {
    const { part } = mount({ duration: Infinity });
    const side = () => {
      const [, right] = /inset\(0px ([^)]*?(?:\([^)]*\))?) /.exec(part(0, "skin").style.clipPath) ?? [];
      return right;
    };
    bars[0]!.remove();
    await sleep(700);
    expect(side()).toBe("calc(50% - 100px)");
    part(0, "pill").style.width = "260px";
    await sleep(100);
    expect(side()).toBe("calc(50% - 130px)");
    bars[1]!.remove();
    await sleep(60);
    part(1, "pill").style.width = "120px";
    await sleep(700);
    expect(part(1, "skin").style.clipPath).toContain("calc(50% - 60px)");
    // Not a bar any more: nothing may be written.
    bars[0]!.undo();
    await sleep(700);
    part(0, "pill").style.width = "100px";
    await sleep(100);
    expect(part(0, "skin").style.clipPath).toBe("");
  });

  it("says the reason of the failure, and dismiss() takes it away", async () => {
    const { log, rows, part } = mount({
      onCommit: () => Promise.reject(new Error("in use")),
      errorMessage: (error: unknown) => `Not deleted: ${(error as Error).message}`,
    });
    bars[0]!.remove();
    await sleep(1000);
    expect(part(0, "status").textContent).toBe("Not deleted: in use");
    bars[0]!.dismiss();
    expect([rows[0]!.dataset.state, part(0, "status").textContent]).toEqual(["idle", ""]);
    expect(log.at(-1)).toBe("idle 0");
  });

  it("without a trigger, Undo gives the focus to what had it, else to the first control of the row", async () => {
    const { rows, part } = mount({ duration: Infinity });
    part(0, "content").innerHTML = `<a href="#a" id="open">Open</a> <button id="more">More</button>`;
    host!.querySelector<HTMLElement>("#more")!.focus();
    bars[0]!.remove();
    expect(document.activeElement).toBe(part(0, "button"));
    bars[0]!.undo();
    expect(document.activeElement!.id).toBe("more");
    // From a menu that is gone by then.
    const item = document.createElement("button");
    rows[0]!.append(item);
    item.focus();
    bars[0]!.remove();
    item.remove();
    part(0, "button").focus();
    bars[0]!.undo();
    expect(document.activeElement!.id).toBe("open");
  });

  it("a row without its content says what is missing", () => {
    const row = document.createElement("div");
    row.dataset.undoBar = "";
    expect(() => attachUndoBar(row)).toThrow(/data-undo-content/);
  });
});
