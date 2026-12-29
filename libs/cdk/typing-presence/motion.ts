import { animateAfter, samplesDuration, springCurve } from "../gestures/index.tsx";
import { createSkinMotion } from "./skin.ts";
import { createWordMotion, FAST, type Play } from "./words.ts";

const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Where the bubble and its dots were on the page, before the message took their place. */
export interface DotsPlace {
  /** The small bubble around the dots. */
  bubble: DOMRect;
  /** Each dot in its order. */
  dots: DOMRect[];
}

/** How a bubble moves. What it shows is decided in `attach.ts`. */
export interface BubbleMotion {
  /** Measures the small bubble, before the large one is laid out. */
  measureDots(): DotsPlace;
  /** The bubble comes out of its lower start corner, and its picture with it. */
  enter(avatar: HTMLElement | null): void;
  /** The small bubble grows into the message that is laid out now. */
  say(from: DotsPlace): void;
  /** The row shrinks out of sight, then `finish` is called. */
  leave(row: HTMLElement, finish: () => void): void;
  /** Everything is where it belongs, at once. */
  settle(): void;
}

/** Prepares the motion of one bubble, whose parts it finds by attribute. */
export function createBubbleMotion(root: HTMLElement, content: HTMLElement): BubbleMotion {
  const skin = createSkinMotion(root.querySelector<HTMLElement>("[data-typing-skin]")!);
  const dots = root.querySelector<HTMLElement>("[data-typing-dots]")!;
  let running: Animation[] = [];

  /** Every motion but the one of the surface goes through here, so that `settle` can end it. */
  const play: Play = (element, frames, timing, wait = 0) => {
    const animation = animateAfter(element, wait, frames, timing);
    running.push(animation);
    return animation;
  };
  const words = createWordMotion(content, play);

  /** Each dot flies to one of the first letters and fades there. */
  const landDots = (from: DOMRect[]): void => {
    const letterAt = firstLetters(content);
    root.setAttribute("data-landing", "");
    dotsIn(dots).forEach((dot, i) => {
      const [was, now] = [from[i]!, dot.getBoundingClientRect()];
      const [x, y] = letterAt(i);
      const start = `translate(${was.left - now.left}px, ${was.top - now.top}px)`;
      const end = `translate(${x - (now.left + now.width / 2)}px, ${y - (now.top + now.height / 2)}px)`;
      const landing = play(
        dot,
        [
          { transform: start, opacity: 0.8 },
          { transform: `${end} scale(0.5)`, opacity: 0 },
        ],
        { duration: 240, easing: FLUID, fill: "forwards" },
      );
      if (i === 0) landing.onfinish = () => root.removeAttribute("data-landing");
    });
  };

  /** Content with elements comes up as one block, because its words cannot be taken apart. */
  const raiseBlock = (): void => {
    const frames = [
      { opacity: 0, transform: "translateY(6px)" },
      { opacity: 1, transform: "none" },
    ];
    play(content, frames, { duration: 280, easing: FAST }, 90);
  };

  const motion: BubbleMotion = {
    measureDots: () => ({
      bubble: root.getBoundingClientRect(),
      dots: dotsIn(dots).map((dot) => dot.getBoundingClientRect()),
    }),
    enter(avatar) {
      const curve = springCurve(420, 24);
      const duration = samplesDuration(curve);
      const isRtl = getComputedStyle(root).direction === "rtl";
      const side = isRtl ? 10 : -10;
      root.style.transformOrigin = startCorner(isRtl);
      play(
        root,
        curve.map((q) => ({
          opacity: Math.min(1, q * 2),
          transform: `translate(${side * (1 - q)}px, ${8 * (1 - q)}px) scale(${0.5 + 0.5 * q})`,
        })),
        { duration },
      );
      if (!avatar) return;
      play(
        avatar,
        curve.map((q) => ({ opacity: Math.min(1, q * 2), transform: `scale(${0.4 + 0.6 * q})` })),
        { duration },
      );
    },
    say(from) {
      skin.grow(from.bubble, root.getBoundingClientRect());
      landDots(from.dots);
      if (content.childElementCount) raiseBlock();
      else words.write();
    },
    leave(row, finish) {
      row.style.transformOrigin = startCorner(getComputedStyle(row).direction === "rtl");
      const frames = [{}, { opacity: 0, transform: "scale(0.7)" }];
      play(row, frames, { duration: 160, easing: FAST, fill: "forwards" }).onfinish = finish;
    },
    settle() {
      skin.stop();
      for (const animation of running) animation.cancel();
      running = [];
      words.stop();
      root.removeAttribute("data-landing");
    },
  };
  return motion;
}

/** The dots as a list, in the order in which they stand. */
const dotsIn = (holder: HTMLElement): HTMLElement[] => [...holder.children] as HTMLElement[];

/** The lower corner on the side where lines start, which is where the dots stand. */
const startCorner = (isRtl: boolean): string => (isRtl ? "100% 100%" : "0 100%");

/** Measures the first line of the message, and gives the place where each of its first letters is about. */
function firstLetters(content: HTMLElement): (index: number) => [x: number, y: number] {
  const { direction, lineHeight } = getComputedStyle(content);
  const box = content.getBoundingClientRect();
  const y = box.top + (parseFloat(lineHeight) || 20) / 2;
  return (index) => [direction === "rtl" ? box.right - 4 - index * 8 : box.left + 4 + index * 8, y];
}
