import { afterEach, describe, expect, it } from "vitest";
import { createFilm, type Film } from "../app-shell/film.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });

/** Waits until a film stands still, or fails after two seconds. */
async function rested(film: Film): Promise<void> {
  for (let i = 0; i < 120 && film.isPlaying; i++) await frames(1);
  expect(film.isPlaying).toBe(false);
}

const leftOf = (element: Element): number => element.getBoundingClientRect().left;

describe("app-shell film", () => {
  let box: HTMLElement;
  let film: Film;
  let arrivals = 0;

  /** A box that the stylesheet puts at its goal; the film draws the difference. */
  function start(): void {
    arrivals = 0;
    box = document.createElement("div");
    box.style.cssText = "position:absolute;left:0;top:0;width:50px;height:50px";
    document.body.append(box);
    film = createFilm({
      draw(put) {
        const width = film.value("width", 0, { precision: 0.05 });
        put(box, { x: width.place, opacity: 1 });
      },
      onRest: () => arrivals++,
    });
    film.value("width", 0, { precision: 0.05 });
  }

  /** Changes the layout to its end and plays the way there. */
  function go(to: number): void {
    film.catchUp();
    film.value("width", 0).goal = to;
    box.style.left = `${to}px`;
    film.play();
  }

  afterEach(() => {
    film.destroy();
    box.remove();
  });

  it("starts where it was, and leaves nothing on the element at the end", async () => {
    start();
    go(200);
    expect(leftOf(box)).toBeLessThan(5);
    await frames(8);
    expect(leftOf(box)).toBeGreaterThan(5);
    expect(leftOf(box)).toBeLessThan(200);
    await rested(film);
    expect(leftOf(box)).toBe(200);
    expect(box.style.transform).toBe("");
    expect(box.style.opacity).toBe("");
    expect(arrivals).toBe(1);
  });

  it("turns around halfway without a jump", async () => {
    start();
    go(200);
    await frames(8);
    const before = leftOf(box);
    go(0);
    expect(Math.abs(leftOf(box) - before)).toBeLessThan(2);
    await rested(film);
    expect(leftOf(box)).toBe(0);
    expect(arrivals).toBe(1);
  });

  it("stays in the hand when a finger takes over", async () => {
    start();
    go(200);
    await frames(8);
    const before = leftOf(box);
    film.hold();
    film.show();
    expect(Math.abs(leftOf(box) - before)).toBeLessThan(2);
    await frames(6);
    expect(Math.abs(leftOf(box) - before)).toBeLessThan(2);
    expect(arrivals).toBe(0);
  });

  it("moves an element that somebody else fades", async () => {
    const both = document.createElement("div");
    both.style.cssText = "position:absolute;left:100px;top:0;width:50px;height:50px";
    document.body.append(both);
    const twice = createFilm({
      draw(put) {
        put(both, { x: twice.value("x", 0).place });
        put(both, { opacity: twice.value("clear", 1).place });
      },
      onRest: () => {},
    });
    twice.value("x", 0);
    twice.value("clear", 1).goal = 0.5;
    twice.value("x", 0).goal = 100;
    twice.play();
    expect(leftOf(both)).toBeCloseTo(0, 0);
    await frames(6);
    expect(leftOf(both)).toBeLessThan(99);
    twice.destroy();
    both.remove();
  });

  it("plays nothing when nothing changes", () => {
    start();
    film.play();
    expect(film.isPlaying).toBe(false);
    expect(box.getAnimations()).toHaveLength(0);
  });

  it("follows a pinned value and stays there until it is let go", async () => {
    start();
    const width = film.value("width", 0);
    width.pin = width.place = 80;
    film.show();
    expect(leftOf(box)).toBe(80);
    film.settle();
    expect(leftOf(box)).toBe(80);

    width.pin = undefined;
    film.play();
    expect(Math.abs(leftOf(box) - 80)).toBeLessThan(2);
    await rested(film);
    expect(leftOf(box)).toBe(0);
    expect(box.style.transform).toBe("");
  });
});
