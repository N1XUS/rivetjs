// Motion of a progress bar, a ring or a meter: what is filled and the number beside it run on one clock, and the end is there before it
// is called the end. Spec: docs/design/specs/2026-12-24-numbers-design.md.
//
// - The page holds the final value from the first moment (`aria-valuenow`, the text, the styles). Everything here lies on top of it and is
//   gone at rest: keyframes on the fill, the letters of the output.
// - A new value takes over the place and the speed of the last one, so many of them in a second never queue.
// - A page that wakes up with this change goes on from what the server wrote.
// - Nothing is created before the first change, and what nobody can see changes at once.
import { springSamples, springValue, type Pose, type SpringValue } from "../gestures/spring.ts";
import { clamp, directionOf, isInView, reducesMotion, setText } from "../gestures/utils.ts";

/** One bar, ring or meter that moves. */
export interface ProgressMover {
  /** The element with the role. */
  on(element: HTMLElement): void;
  /**
   * The value is about to be written. `percentage` is undefined while nobody knows it, `textAt` is the text of a value on the way there
   * (undefined when the text is not the number).
   */
  to(percentage: number | undefined, textAt: (percentage: number) => string | undefined): void;
}

/** The `motion` prop of `ProgressBar` and `Meter`: makes the mover of one of them. Nothing moves on the server. */
export type ProgressMotion = () => ProgressMover | undefined;

export interface ProgressMotionOptions {
  /**
   * What is filled. A `bar` is as wide as its track and shifted out by `translate`, a `ring` is a circle drawn by `stroke-dashoffset`.
   * @default "bar"
   */
  kind?: "bar" | "ring";
  /** Finds what is filled inside the element. @default ".rv-ProgressFill" */
  fill?: string;
  /** Finds the number inside the element. Words of your own in it stay as they are. @default ".rv-ProgressOutput" */
  output?: string;
}

/** Springs without a swing: a lump that arrives, the last one, and the running piece that goes to the start. */
const LUMP = { stiffness: 100, damping: 20 };
const LAST = { stiffness: 169, damping: 26 };
const START = { stiffness: 324, damping: 36 };
/** Percent. Closer than this nobody sees that it still moves, and it can be called done. */
const NEAR = 0.6;
/** The ring shows this much of itself while nobody knows the value. */
const PIECE = 25;
const FADE = 140;

/** Where the element stands by its attributes, which are still the server's when a page wakes up. */
function readPercentage(element: Element): number | undefined {
  const now = element.getAttribute("aria-valuenow");
  if (now === null) return undefined;
  const min = Number(element.getAttribute("aria-valuemin") ?? 0);
  const max = Number(element.getAttribute("aria-valuemax") ?? 100);
  return max === min ? 0 : clamp(((Number(now) - min) / (max - min)) * 100, 0, 100);
}

export function progressMotion(options: ProgressMotionOptions = {}): ProgressMotion {
  const { kind = "bar", fill: fillSelector = ".rv-ProgressFill", output: outputSelector = ".rv-ProgressOutput" } = options;
  const isRing = kind === "ring";

  return () => {
    if (typeof document === "undefined") return undefined;
    let root: HTMLElement | undefined;
    let isKnown = false;
    let last: number | undefined;
    let clock: SpringValue | undefined;
    let fill: HTMLElement | SVGElement | null = null;
    let textOf: (percentage: number) => string | undefined;
    let words: { element: HTMLElement; text: string } | undefined;
    /** Start edge of the running piece, in percent of the track, on its way to 0. */
    let edge: { start: number; samples: readonly number[] } | undefined;
    let edgeAnimation: Animation | undefined;
    /** There was no number before: it has nothing to count from, and stands there at once. */
    let isFirst = false;
    let isQueued = false;
    /** What the picture showed before the changes of this moment. */
    let shown: { percentage: number | undefined; piece?: [start: number, end: number]; turn?: number } | undefined;

    const say = (percentage: number): void => {
      if (words) setText(words.element, textOf(percentage) ?? words.text);
    };
    /** Everything is as the page has it. */
    const rest = (): void => {
      root!.removeAttribute("data-moving");
      isFirst = false;
      if (words) setText(words.element, words.text);
      words = undefined;
      edgeAnimation?.cancel();
      edge = edgeAnimation = undefined;
      if (!fill) return;
      fill.style.removeProperty(isRing ? "stroke-dashoffset" : "translate");
      fill.style.removeProperty("--progress-paint");
      fill.removeAttribute("data-settling");
    };

    const make = (at: number): SpringValue => {
      const element = fill!;
      const length = isRing ? parseFloat(getComputedStyle(element).strokeDasharray) || 0 : 0;
      const way = directionOf(root!);
      return springValue(at, {
        precision: 0.1,
        pose: (value): ReturnType<Pose> => [
          [element, isRing ? { strokeDashoffset: String(length * (1 - value / 100)) } : { translate: `${(value - 100) * way}%` }],
        ],
        follow(value) {
          const isThere = last !== undefined && Math.abs(value - last) < NEAR;
          say(isThere ? last! : value);
          if (!isThere) return;
          root!.removeAttribute("data-moving");
          isFirst = false;
        },
      });
    };

    const edgeAt = (ms: number): number => {
      if (!edge) return 0;
      const i = ((performance.now() - edge.start + ms) * 60) / 1000;
      const from = edge.samples[Math.floor(i)] ?? 0;
      return from + ((edge.samples[Math.floor(i) + 1] ?? 0) - from) * (i % 1);
    };
    /** The start of the piece runs inside the fill: `::before` is the paint, the fill itself is the window that ends at the value. */
    const moveEdge = (value: SpringValue): void => {
      edgeAnimation?.cancel();
      edgeAnimation = undefined;
      const left = edge ? edge.samples.length - ((performance.now() - edge.start) * 60) / 1000 : 0;
      if (left <= 1) {
        edge = undefined;
        fill!.removeAttribute("data-settling");
        return;
      }
      const way = directionOf(root!);
      const frames = Array.from({ length: Math.ceil(left) + 1 }, (_, i) => {
        const ms = (i * 1000) / 60;
        return { translate: `${(edgeAt(ms) - value.at(ms) + 100) * way}%` };
      });
      edgeAnimation = fill!.animate(frames, { duration: ((frames.length - 1) * 1000) / 60, pseudoElement: "::before" });
      const mine = edgeAnimation;
      mine.onfinish = () => {
        if (edgeAnimation !== mine) return;
        edge = edgeAnimation = undefined;
        fill?.removeAttribute("data-settling");
      };
    };

    const start = (): void => {
      isQueued = false;
      const before = shown!;
      shown = undefined;
      if (!root?.isConnected) return;
      const found = root.querySelector<HTMLElement | SVGElement>(fillSelector);
      if (found !== fill) {
        clock?.stop();
        clock = undefined;
        fill = found;
      }
      const output = root.querySelector<HTMLElement>(outputSelector);
      // The page has written the last value there. Any other words are the app's.
      const isNumber = output && last !== undefined && output.textContent === textOf(last);
      const wasMoving = clock?.isMoving;
      if (!fill || typeof fill.animate !== "function" || reducesMotion() || !isInView(root)) {
        clock?.stop();
        clock = undefined;
        return rest();
      }
      if (before.percentage === undefined && last !== undefined) isFirst = true;
      words = isNumber && !isFirst ? { element: output, text: output.textContent } : undefined;
      if (last === undefined) {
        if (!isRing) {
          clock?.stop();
          clock = undefined;
          rest();
          fill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE });
          return;
        }
      } else root.setAttribute("data-moving", "true");

      const target = last ?? PIECE;
      const from = before.percentage ?? (isRing ? PIECE : (before.piece?.[1] ?? 0));
      if (!wasMoving) {
        clock = make(from);
      }
      if (before.piece) {
        const { piece } = before;
        // The paint of the app, whatever it is, on the piece.
        fill.style.setProperty("--progress-paint", getComputedStyle(fill).background);
        fill.setAttribute("data-settling", "true");
        edge = { start: performance.now(), samples: springSamples(piece[0], 0, { ...START, precision: 0.1 }) };
      }
      if (before.turn) {
        const { turn } = before;
        (fill as SVGElement).ownerSVGElement?.animate([{ transform: `rotate(${turn}deg)` }, { transform: "rotate(360deg)" }], {
          duration: 300 * (1 - turn / 360) + 80,
          easing: "ease-out",
        });
      }
      say(clock!.get());
      clock!.to(target, { ...(target === 100 || before.percentage === undefined ? LAST : LUMP), onRest: rest });
      if (edge) moveEdge(clock!);
    };

    /** Where the running piece is in this very moment: once the value is written its loop is over. */
    const look = (): typeof shown => {
      if (last !== undefined || !root) return { percentage: last };
      const running = root.querySelector<HTMLElement | SVGElement>(fillSelector);
      if (!running || reducesMotion() || !isInView(root)) return { percentage: undefined };
      if (isRing) {
        const matrix = new DOMMatrixReadOnly(getComputedStyle((running as SVGElement).ownerSVGElement ?? running).transform);
        return { percentage: undefined, turn: ((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI + 360) % 360 };
      }
      const track = running.parentElement!.getBoundingClientRect();
      const at = running.getBoundingClientRect();
      const [from, to] = directionOf(root) > 0 ? [at.left - track.left, at.right - track.left] : [track.right - at.right, track.right - at.left];
      const end = clamp((to / (track.width || 1)) * 100, 0, 100);
      return { percentage: undefined, piece: [Math.min((from / (track.width || 1)) * 100, end), end] };
    };

    return {
      on(element) {
        root = element;
        // A page that wakes up: the element is there already, with what the server wrote.
        if (!isKnown && element.isConnected) {
          last = readPercentage(element);
          isKnown = true;
        }
      },
      to(percentage, textAt) {
        textOf = textAt;
        if (!isKnown || percentage === last) {
          isKnown = true;
          last = percentage;
          return;
        }
        shown ??= look();
        last = percentage;
        if (isQueued) return;
        isQueued = true;
        // The other parts write their final values in the same go: the motion begins when they have, before the browser draws.
        queueMicrotask(start);
      },
    };
  };
}
