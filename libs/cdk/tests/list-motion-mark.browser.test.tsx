// List motion together with the mark under the pointer (`@rivetjs/cdk/row-mark`), and with a window that changes its size meanwhile.
import { afterEach, expect, it } from "vitest";

import { attachListMotion } from "../list-motion/index.ts";
import { attachRowMark } from "../row-mark/index.ts";

let undo: (() => void)[] = [];
afterEach(() => {
  for (const fn of undo.reverse()) fn();
  undo = [];
});

function mount() {
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = `<style>.marked{position:relative;isolation:isolate}.marked[data-row-mark]::before{content:"";position:absolute;z-index:-1;top:var(--rv-row-mark-top);left:0;width:9px;height:var(--rv-row-mark-height)}</style>
    <div class="marked">${[..."abcdef"].map((key) => `<div role="option" data-key="${key}" style="height:40px">${key}</div>`).join("")}</div>`;
  const list = host.querySelector<HTMLElement>(".marked")!;
  const motion = attachListMotion();
  const mark = attachRowMark(list);
  undo.push(() => host.remove(), motion.destroy, mark.destroy);
  const row = (key: string): HTMLElement => list.querySelector<HTMLElement>(`[data-key=${key}]`)!;
  return {
    host,
    list,
    motion,
    row,
    point: (key: string, y = 1) => row(key).dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: 1, clientY: y })),
    async remove(key: string) {
      host.addEventListener("click", () => (motion.before({ rows: list }), row(key).remove()), { once: true });
      host.dispatchEvent(new MouseEvent("click"));
      // The mark hears of it one task later at the latest.
      await new Promise((resolve) => setTimeout(resolve, 30));
    },
  };
}

it("rows below the marked one go: the mark stays, and the copies do not show it", async () => {
  const { host, list, point, remove } = mount();
  point("b");
  await remove("d");
  expect(list.dataset.rowMark).toBe("on");
  expect(getComputedStyle(host.querySelector("[data-list-leaving]")!, "::before").visibility).toBe("hidden");
});

it("the marked row gets another place or goes: no mark until the pointer moves", async () => {
  const { list, point, remove } = mount();
  point("d");
  await remove("b");
  expect(list.dataset.rowMark).toBe("");
  point("d");
  expect(list.dataset.rowMark, "the pointer has not moved").toBe("");
  point("d", 2);
  expect(list.dataset.rowMark).toBe("on");
  expect(list.style.getPropertyValue("--rv-row-mark-top"), "where the row goes to, not where it is on its way").toBe("80.00px");
  await remove("d");
  expect(list.dataset.rowMark).toBe("");
});

it("a list that moves itself (it stands in the middle of the page) takes the mark along with its row", async () => {
  const { host, list, point, row, remove } = mount();
  host.style.cssText = "display: grid; align-content: center; height: 600px";
  point("b");
  const top = (): number =>
    list.getBoundingClientRect().top +
    parseFloat(getComputedStyle(list, "::before").top) +
    new DOMMatrixReadOnly(getComputedStyle(list, "::before").transform).f;
  const before = row("b").getBoundingClientRect().top;
  expect(top()).toBeCloseTo(before, 0);
  await remove("e");
  for (const ms of [0, 60, 150, 1e4]) {
    for (const animation of document.getAnimations())
      if (!(animation instanceof CSSTransition))
        (animation.pause(), (animation.currentTime = Math.min(ms, (animation.effect!.getTiming().duration as number) - 0.001)));
    if (!ms) expect(row("b").getBoundingClientRect().top).toBeCloseTo(before, 0);
    expect(Math.abs(top() - row("b").getBoundingClientRect().top), `${ms} ms`).toBeLessThan(0.6);
  }
  expect(list.dataset.rowMark).toBe("on");
});

it("another height of the window (a phone's keyboard) does not end a motion", async () => {
  const { motion, remove } = mount();
  await remove("b");
  dispatchEvent(new Event("resize"));
  expect(motion.isMoving).toBe(true);
});

it("the mark of a row that went leaves no room behind: not in the list, and not for what stands below it", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  undo.push(() => host.remove());
  host.innerHTML = `<style>.marked{position:relative;isolation:isolate;overflow-y:auto;flex:1;min-height:0}.marked[data-row-mark]::before{content:"";position:absolute;z-index:-1;top:var(--rv-row-mark-top, 0);left:0;width:9px;height:var(--rv-row-mark-height, 0)}</style>
    <div class="card" style="position:fixed;top:20px;left:20px;width:200px;max-height:190px;display:flex;flex-direction:column;overflow:hidden;background:white">
      <div class="marked">${[..."abcdef"].map((key) => `<div role="option" data-key="${key}" style="height:40px">${key}</div>`).join("")}</div>
      <footer style="height:30px;flex:none">foot</footer></div>`;
  const list = host.querySelector<HTMLElement>(".marked")!;
  const foot = host.querySelector("footer")!;
  const motion = attachListMotion();
  const mark = attachRowMark(list);
  undo.push(motion.destroy, mark.destroy);
  list.querySelector("[data-key=d]")!.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: 1, clientY: 1 }));
  expect(list.dataset.rowMark).toBe("on");
  const { top } = foot.getBoundingClientRect();
  host.addEventListener(
    "click",
    () => {
      motion.before({ rows: list });
      for (const key of "bcdef") list.querySelector(`[data-key=${key}]`)!.remove();
    },
    { once: true },
  );
  host.dispatchEvent(new MouseEvent("click"));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const all = document.getAnimations();
  expect(all.length).toBeGreaterThan(0);
  for (const animation of all) (animation.pause(), (animation.currentTime = 0));
  expect(foot.getBoundingClientRect().top).toBeCloseTo(top, 0);
  for (const animation of all) animation.finish();
  await new Promise((resolve) => setTimeout(resolve, 60));
  expect(foot.getBoundingClientRect().top).toBeCloseTo(60, 0);
  expect(list.scrollHeight).toBe(list.clientHeight);
});

it("the page's first click only hides the row under the pointer until the next frame, already emptied: it goes like any other", async () => {
  const { host, list, motion, row } = mount();
  const [gone, next] = [row("b"), row("c")];
  const before = next.getBoundingClientRect().top;
  host.addEventListener(
    "click",
    () => {
      motion.before({ rows: list });
      gone.textContent = "";
      Object.assign(gone.style, { display: "block", position: "absolute", visibility: "hidden" });
      gone.hidden = true;
    },
    { once: true },
  );
  host.dispatchEvent(new MouseEvent("click"));
  await Promise.resolve();
  for (const animation of document.getAnimations()) (animation.pause(), (animation.currentTime = 0));
  gone.remove();
  const leaving = [...document.querySelectorAll("[data-list-leaving]")];
  expect(leaving.map((box) => [box.textContent!.trim(), box.querySelector("[hidden]")])).toEqual([["b", null]]);
  expect(next.getBoundingClientRect().top).toBeCloseTo(before, 0);
});

it("a popover that goes to the other side of its field takes the rows there at once", async () => {
  const { host, motion, remove, row } = mount();
  host.dataset.placement = "top";
  await remove("b");
  host.dataset.placement = "top";
  await Promise.resolve();
  expect(motion.isMoving, "placed again, on the same side").toBe(true);
  host.dataset.placement = "bottom";
  await Promise.resolve();
  expect(motion.isMoving).toBe(false);
  expect(row("c").getBoundingClientRect().top - row("a").getBoundingClientRect().top).toBeCloseTo(40, 0);
});
