// The motion of panels (`@rivetjs/cdk/panel-motion`) under very different styles: nothing jumps when it ends, whatever the page looks like.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Menu, MenuItem, MenuTrigger, SubmenuTrigger } from "../menu/index.tsx";
import { attachPanelMotion, attachTooltipMotion, drillIn } from "../panel-motion/index.ts";
import { attachRowMark } from "../row-mark/index.ts";
import { Popover } from "../popover/index.tsx";

const STYLES: Record<string, string> = {
  plain: "",
  Georgia: "* { font-family: Georgia, serif }",
  "mono 13": "* { font: 13px monospace }",
  "24 bold": "* { font-size: 24px; font-weight: 700 }",
  "wide letters": "* { letter-spacing: 0.2em; line-height: 2 }",
  "large padding": "[role=menu] { padding: 30px 9px 14px } [role=menuitem] { padding: 14px 22px }",
  "thick border": ".rv-Popover { border: 7px solid red; border-top-width: 3px }",
  "content box": "* { box-sizing: content-box !important } .rv-Popover { padding: 5px; border: 2px solid red }",
  "no corners": ".rv-Popover { border-radius: 0 }",
  "different corners": ".rv-Popover { border-radius: 40px 4px 20px 0 }",
  "tiny trigger": ".rv-Button { width: 6px; height: 6px; padding: 0; overflow: hidden }",
  "wide trigger": ".rv-Button { width: 420px; height: 90px }",
  "to the left": ":root { direction: rtl }",
  zoomed: ":root { zoom: 1.25 }",
  "half seen": ".rv-Popover { opacity: 0.9 } [role=menuitem] { opacity: 0.6 } .rv-Popover > * { transform: translateY(3px) }",
};
const BASE = `<style>* { box-sizing: border-box } .rv-Popover { background: white; border-radius: 16px; overflow: auto } [role=menu] { padding: 4px; position: relative }
[role=menuitem] { display: block; padding: 8px 12px; border-radius: 9px } [data-row-mark]::before { content: ""; position: absolute }</style>`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async (ms = 0) => {
  for (let i = 0; i < 3; i++) await flush();
  if (ms) await wait(ms);
};
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const press = (element: Element, pointerType = "mouse") => {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, pointerType, button: 0, clientX: left + width / 2, clientY: top + height / 2, detail: 1 };
  element.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
  element.dispatchEvent(new PointerEvent("pointerup", at));
  element.dispatchEvent(new MouseEvent("click", at));
};
const panels = () => [...document.querySelectorAll<HTMLElement>(".rv-Popover:not([data-panel-front])")];
const rowOf = (text: string) => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")].find((row) => row.textContent!.trim().startsWith(text))!;
const scripted = () => document.getAnimations().filter((animation) => !(animation instanceof CSSTransition));

/** The part of an element that is not cut away by a box around it. */
const seenOf = (element: Element): number[] => {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(box);
    if (overflowX === "visible" && overflowY === "visible") continue;
    const edge = box.getBoundingClientRect();
    [left, top, right, bottom] = [Math.max(left, edge.left), Math.max(top, edge.top), Math.min(right, edge.right), Math.min(bottom, edge.bottom)];
  }
  return [left, top, right - left, bottom - top];
};
/** Everything that is seen of the panels: places, sizes and light, with the light of what is around. */
const look = (): Record<string, number[]> => {
  const seen: Record<string, number[]> = {};
  for (const element of [...panels(), ...document.querySelectorAll<HTMLElement>("[role=menuitem]")]) {
    let light = 1;
    for (let box: Element | null = element; box; box = box.parentElement) light *= Number(getComputedStyle(box).opacity);
    const box = seenOf(element);
    // What nobody sees may lie anywhere, or be gone.
    if (light < 0.01 || box[2]! <= 0.5 || box[3]! <= 0.5) continue;
    seen[`${element.role ?? "panel"} ${element.textContent!.slice(0, 12)}`] = [...box, light * 100];
  }
  return seen;
};
/** Holds the motion at its last moment, lets it end, and compares. */
const endsSmoothly = async () => {
  await until(() => scripted().length > 0);
  for (const animation of scripted()) {
    animation.pause();
    animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.01;
  }
  const last = look();
  for (const animation of scripted()) animation.finish();
  await until(() => scripted().length === 0);
  await settle(30);
  const rest = look();
  expect(Object.keys(last).sort()).toEqual(Object.keys(rest).sort());
  for (const [name, values] of Object.entries(rest)) values.forEach((value, i) => expect(Math.abs(value - last[name]![i]!), `${name} ${i}`).toBeLessThan(0.75));
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const finger: typeof drillIn = (row, isRootOpen) => {
  const own = window.matchMedia;
  window.matchMedia = ((query: string) => (query.includes("coarse") ? { matches: true } : own.call(window, query))) as typeof matchMedia;
  try {
    return drillIn(row, isRootOpen);
  } finally {
    window.matchMedia = own;
  }
};

describe.each(Object.entries(STYLES))("%s", (_name, css) => {
  const start = () => {
    const style = document.createElement("style");
    style.textContent = css;
    document.body.insertAdjacentHTML("beforeend", BASE);
    document.body.append(style);
    render(() => (
      <div style={{ position: "absolute", left: "30px", top: "20px" }}>
        <MenuTrigger>
          <Button>More</Button>
          <Popover motion={attachPanelMotion} placement="bottom start">
            <Menu rowMark={attachRowMark} aria-label="File">
              <MenuItem>Rename</MenuItem>
              <SubmenuTrigger drillIn={finger}>
                <MenuItem>Move to</MenuItem>
                <Popover motion={attachPanelMotion}>
                  <Menu aria-label="Folders">
                    <MenuItem>A</MenuItem>
                    <MenuItem>B</MenuItem>
                    <MenuItem>C</MenuItem>
                  </Menu>
                </Popover>
              </SubmenuTrigger>
            </Menu>
          </Popover>
        </MenuTrigger>
      </div>
    ));
  };

  it("opens, goes into a submenu and back without a jump at the end", async () => {
    start();
    press(document.querySelector(".rv-Button")!, "touch");
    await endsSmoothly();
    const [ground] = panels();
    const firstRow = rowOf("Rename").getBoundingClientRect().top;
    const height = ground!.offsetHeight;
    press(rowOf("Move to"), "touch");
    await endsSmoothly();
    // The row that leads back stands where the first row stood, and what is below it fits.
    expect(Math.abs(rowOf("Move to").getBoundingClientRect().top - firstRow)).toBeLessThan(0.75);
    const last = rowOf("C").getBoundingClientRect();
    expect(last.bottom).toBeLessThanOrEqual(ground!.getBoundingClientRect().bottom + 0.75);
    expect(Math.abs(last.left - rowOf("Move to").getBoundingClientRect().left)).toBeLessThan(0.75);
    press(rowOf("Move to"), "touch");
    await endsSmoothly();
    expect(ground!.offsetHeight).toBe(height);
  });

  it("keeps the lower border while the menu changes its height", async () => {
    start();
    press(document.querySelector(".rv-Button")!, "touch");
    await endsSmoothly();
    const ground = panels()[0]!;
    const { borderBottomWidth, borderBottomColor } = getComputedStyle(ground);
    for (const _way of ["in", "back"]) {
      press(rowOf("Move to"), "touch");
      await until(() => scripted().length > 0);
      const edge = document.querySelector<HTMLElement>("[data-panel-edge]");
      expect(!!edge).toBe(parseFloat(borderBottomWidth) > 0);
      for (const at of edge ? [0, 0.3, 0.7] : []) {
        for (const animation of scripted()) {
          animation.pause();
          animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) * at;
        }
        const [, top, , height] = seenOf(ground);
        const own = edge!.getBoundingClientRect();
        expect(Math.abs(own.bottom - top! - height!), `${at}`).toBeLessThan(0.75);
        // Nothing of it above the menu.
        expect(own.top).toBeGreaterThan(top!);
        expect(getComputedStyle(edge!).borderBottomColor).toBe(borderBottomColor);
      }
      for (const animation of scripted()) animation.finish();
      await until(() => scripted().length === 0);
      await settle(30);
      expect(document.querySelector("[data-panel-edge]")).toBeNull();
    }
  });

  it("lays the mark exactly under the row", async () => {
    start();
    press(document.querySelector(".rv-Button")!);
    await until(() => panels().length === 1 && !panels()[0]!.getAnimations().length);
    await settle(50);
    const row = rowOf("Move to");
    const list = document.querySelector<HTMLElement>("[role=menu]")!;
    row.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    const [top, left, width, height, radius] = ["top", "left", "width", "height", "radius"].map((name) => list.style.getPropertyValue(`--rv-row-mark-${name}`));
    const probe = document.createElement("i");
    list.append(probe);
    Object.assign(probe.style, { position: "absolute", boxSizing: "border-box", top, left, width, height });
    const [mark, at] = [probe.getBoundingClientRect(), row.getBoundingClientRect()];
    for (const side of ["left", "top", "right", "bottom"] as const) expect(Math.abs(mark[side] - at[side]), side).toBeLessThan(0.75);
    expect(radius).toBe("9px");
  });

  it("hands a tooltip over without a jump at the end", async () => {
    document.body.innerHTML = `${BASE}<style>${css.replaceAll(".rv-Popover", ".tip")}</style>
      <div id="a" class="tip" style="position:absolute;left:40px;top:100px;padding:4px 8px;background:white;box-shadow:0 2px 6px #0003">Old</div>
      <div id="b" class="tip" style="position:absolute;left:110px;top:100px;padding:4px 8px;background:white;box-shadow:0 2px 6px #0003">New words</div>`;
    const source = { anchor: () => null, trigger: () => null, placement: () => "bottom" as const };
    const [a, b] = [document.querySelector<HTMLElement>("#a")!, document.querySelector<HTMLElement>("#b")!];
    const [old, next] = [attachTooltipMotion(a, source), attachTooltipMotion(b, source)];
    await old.open();
    const box = b.getBoundingClientRect();
    const light = getComputedStyle(b).opacity;
    void old.close();
    const there = next.open();
    for (const animation of scripted()) {
      animation.pause();
      animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.01;
    }
    const last = b.getBoundingClientRect();
    expect(Math.abs(last.left - box.left)).toBeLessThan(0.75);
    expect(Math.abs(last.width - box.width)).toBeLessThan(0.75);
    expect(Math.abs(Number(getComputedStyle(b).opacity) - Number(light))).toBeLessThan(0.02);
    // The opening ends exactly at its edges.
    let cut = { left: -1e6, right: 1e6 };
    for (let around = b.parentElement; around; around = around.parentElement) {
      if (getComputedStyle(around).overflowX !== "clip") continue;
      const edge = around.getBoundingClientRect();
      cut = { left: Math.max(cut.left, edge.left), right: Math.min(cut.right, edge.right) };
    }
    expect(Math.abs(cut.right - box.right)).toBeLessThan(0.75);
    for (const animation of scripted()) animation.finish();
    await there;
    expect(b.getBoundingClientRect().left).toBeCloseTo(box.left, 1);
    expect(getComputedStyle(b).opacity).toBe(light);
    next.destroy();
    old.destroy();
  });
});
