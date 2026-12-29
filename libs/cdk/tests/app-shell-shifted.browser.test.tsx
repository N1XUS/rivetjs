import { afterEach, describe, expect, it } from "vitest";
import { addFollowed } from "../app-shell/followed.ts";
import { addShifted } from "../app-shell/shifted.ts";
import { createStage, type Stage } from "../app-shell/stage.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });

/** A bar over a page beside a menu. A row of the page has its time at the end, a card stands in the middle. */
const STYLES = `
  .t-shell { position: relative; width: 800px; height: 300px; overflow: hidden; --menu: 240px }
  .t-shell[data-closed] { --menu: 56px }
  .t-bar { position: absolute; inset: 0 0 auto; display: flex; padding-inline-start: var(--menu) }
  .t-page { position: absolute; top: 40px; margin-inline: var(--menu) 0; inset-inline: 0 }
  .t-row { display: flex; justify-content: space-between }
  .t-card { width: 200px; height: 20px; margin-inline: auto }
  .t-group { display: flex; box-sizing: border-box; padding: 0 10px; background: rgb(240, 240, 240) }
  .t-group > b { flex: 1 1 0 }
  .t-far { margin-top: 5000px; display: flex; justify-content: space-between }`;

const PAGE = `
  <div class="t-bar" data-shell-strip><b class="t-name">Orders</b></div>
  <main class="t-page" data-shell-page data-shell-follow="x">
    <h1 class="t-title">Orders</h1>
    <div class="t-row"><b class="t-word">Hotel</b><b class="t-time"><i>06:25</i></b></div>
    <div class="t-card"></div>
    <div class="t-group"><b class="t-first">1</b><b class="t-second">2</b></div>
    <div class="t-far"><b>a</b><b class="t-unseen">b</b></div>
  </main>`;

describe("app-shell shifted", () => {
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let stage: Stage;
  const find = (name: string): HTMLElement => root.querySelector(`.t-${name}`)!;
  /** Where an element starts on the screen, or ends in a text from right to left. */
  const at = (name: string): number => find(name).getBoundingClientRect()[root.dir === "rtl" ? "right" : "left"];

  /** Writes the page and follows it as the shell does. */
  function start(direction: "ltr" | "rtl" = "ltr"): void {
    style = document.createElement("style");
    style.textContent = STYLES;
    root = document.createElement("div");
    root.className = "t-shell";
    root.dir = direction;
    root.innerHTML = PAGE;
    document.body.append(style, root);
    stage = createStage(root);
    addFollowed(root, stage);
    addShifted(root, stage);
  }

  /** Opens or closes the menu: the layout first, then the way there. */
  function toggle(): void {
    root.toggleAttribute("data-closed");
    stage.play();
  }

  afterEach(() => {
    stage.film.destroy();
    root.remove();
    style.remove();
  });

  for (const direction of ["ltr", "rtl"] as const) {
    it(`jumps with nothing when the page changes its width (${direction})`, async () => {
      start(direction);
      for (const _ of ["shut", "open"]) {
        const names = ["name", "title", "word", "time", "card"];
        const before = names.map(at);
        toggle();
        let last = names.map(at);
        names.forEach((name, i) => expect(Math.abs(last[i]! - before[i]!), name).toBeLessThan(1.5));
        for (let i = 0; i < 90 && stage.film.isPlaying; i++) {
          await frames(1);
          const now = names.map(at);
          // The end of the row stands still, whatever its start does.
          expect(Math.abs(now[3]! - before[3]!)).toBeLessThan(1.5);
          // What the bar says goes with the page.
          expect(Math.abs(now[0]! - now[1]!)).toBeLessThan(1);
          last = now;
        }
        expect(stage.film.isPlaying).toBe(false);
        names.forEach((name, i) => expect(Math.abs(last[i]! - at(name)), name).toBeLessThan(1.5));
      }
      for (const element of root.querySelectorAll<HTMLElement>("*")) expect(element.style.cssText).toBe("");
    });
  }

  for (const direction of ["ltr", "rtl"] as const) {
    it(`lets what has a ground of its own get wider and narrower with the page (${direction})`, async () => {
      start(direction);
      const far = (): number => find("group").getBoundingClientRect()[root.dir === "rtl" ? "left" : "right"];
      const edge = far();
      for (const _ of ["shut", "open"]) {
        const [group, second] = [at("group"), at("second")];
        toggle();
        expect(Math.abs(at("group") - group)).toBeLessThan(1.5);
        expect(Math.abs(at("second") - second)).toBeLessThan(1.5);
        for (let i = 0; i < 90 && stage.film.isPlaying; i++) {
          // Its end stands where the page ends, in every picture.
          expect(Math.abs(far() - edge)).toBeLessThan(1.5);
          await frames(1);
        }
        expect(stage.film.isPlaying).toBe(false);
      }
      expect(find("group").style.cssText).toBe("");
    });
  }

  it("gives a ground its own inline size back, also after a turn halfway", async () => {
    start();
    find("group").style.maxWidth = "900px";
    toggle();
    await frames(6);
    const before = find("group").getBoundingClientRect().width;
    toggle();
    expect(Math.abs(find("group").getBoundingClientRect().width - before)).toBeLessThan(12);
    for (let i = 0; i < 90 && stage.film.isPlaying; i++) await frames(1);
    expect(find("group").getBoundingClientRect().width).toBe(560);
    expect(find("group").style.cssText).toBe("max-width: 900px;");
  });

  it("turns around halfway without a jump", async () => {
    start();
    toggle();
    await frames(6);
    const before = ["time", "card", "name"].map(at);
    toggle();
    ["time", "card", "name"].forEach((name, i) => expect(Math.abs(at(name) - before[i]!)).toBeLessThan(3));
  });

  it("leaves alone what is out of sight, and what has a transform of its own", () => {
    start();
    find("time").style.transform = "rotate(3deg)";
    toggle();
    expect(find("unseen").getAnimations()).toHaveLength(0);
    expect(find("time").getAnimations()).toHaveLength(0);
    expect(find("card").getAnimations()).toHaveLength(1);
  });

  it("stays in the hand of somebody who pulls", async () => {
    start();
    const before = at("time");
    const hand = stage.scrub(() => root.setAttribute("data-closed", ""));
    hand.to(0.5);
    expect(Math.abs(at("time") - before)).toBeLessThan(1.5);
    hand.release(4);
    await frames(2);
    expect(Math.abs(at("time") - before)).toBeLessThan(1.5);
  });

  it("does nothing when the whole shell gets another width", () => {
    start();
    root.style.width = "600px";
    stage.jump();
    expect(find("time").getAnimations()).toHaveLength(0);
    expect(find("page").style.width).toBe("");
  });
});
