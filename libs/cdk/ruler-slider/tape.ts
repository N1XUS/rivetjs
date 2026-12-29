import { clamp, directionOf, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import { rulerSpan, rulerSteps, rulerValue } from "./scale.ts";
import type { RulerSliderOptions } from "./types.ts";

/** Marks this far to each side are ready, in pixels: more than half of the widest ruler that makes sense. */
export const REACH = 700;

/** The marks under the needle. Holds only the part of the ruler that can be seen or passed before the next stop. */
export interface RulerTape {
  /** Pixels from the first mark to the needle. */
  readonly place: SpringValue;
  /** Pixels from one mark to the next. */
  readonly gap: number;
  /** `-1` on right to left pages: the marks run the other way. */
  readonly sign: 1 | -1;
  /** Reads the direction and the gap again. The needle stays on its mark. */
  measure: () => void;
  /** Puts the marks between two places, in pixels, on the tape. `isForced`: also when they are there already. */
  cover: (from: number, to: number, isForced?: boolean) => void;
}

/** Lays out and moves the tape. `index`: the mark it starts at. `onPlace` hears every place the needle comes to. */
export function createTape(
  root: HTMLElement,
  options: RulerSliderOptions,
  index: number,
  onPlace: (place: number) => void,
): RulerTape {
  /** Finds a part of the ruler by its attribute. */
  const part = (name: string): HTMLElement => root.querySelector<HTMLElement>(`[data-ruler-${name}]`)!;
  const tape = part("tape");
  const strips = { minor: part("minor"), major: part("major") };
  const labels = [...tape.querySelectorAll<HTMLElement>("[data-ruler-label]")];
  const spare = labels[0];

  /** Everything on the tape is placed from this mark. */
  let base = Number(tape.dataset.base) || 0;
  let sign = directionOf(root);
  let gap = 20;
  /** The first and the last mark on the tape. */
  let ready = marksOf(strips.minor);

  const place = springValue(index * gap, {
    pose: (value) => [[tape, { transform: `translate3d(${-sign * (value - base * gap)}px, 0, 0)` }]],
    follow: onPlace,
  });

  /** Says where a strip of marks begins and how long it is. CSS turns both into pixels. */
  const lay = (strip: HTMLElement, from: number, to: number): void => {
    strip.dataset.from = String(from);
    strip.dataset.to = String(to);
    strip.style.setProperty("--from", String(from - base));
    strip.style.setProperty("--marks", String(to - from));
    strip.hidden = from < 0;
  };
  /** Adds one more label, a copy of the first one. */
  const addLabel = (): HTMLElement => {
    const label =
      (spare?.cloneNode(false) as HTMLElement | undefined) ?? root.ownerDocument.createElement("span");
    label.setAttribute("data-ruler-label", "");
    tape.append(label);
    labels.push(label);
    return label;
  };
  /** Writes the labels of these marks, and hides the ones that are left over. */
  const layLabels = (marks: readonly number[]): void => {
    marks.forEach((mark, i) => {
      const label = labels[i] ?? addLabel();
      label.hidden = false;
      label.style.setProperty("--at", String(mark - base));
      label.textContent = (options.formatLabel ?? options.formatValue)(rulerValue(mark, options));
    });
    for (const label of labels.slice(marks.length)) label.hidden = true;
  };

  const self: RulerTape = {
    place,
    get gap() {
      return gap;
    },
    get sign() {
      return sign;
    },
    measure() {
      sign = directionOf(root);
      const next = gapOf(strips.minor) || gap;
      if (next === gap) return;
      const at = place.get() / gap;
      gap = next;
      place.set(at * gap);
    },
    cover(from, to, isForced = false) {
      const steps = rulerSteps(options);
      const first = clamp((from - REACH) / gap, 0, steps);
      const last = clamp((to + REACH) / gap, 0, steps);
      if (!isForced && first >= ready[0] && last <= ready[1]) return;
      // More than needed now, so a finger that goes on does not ask again with the next pixel.
      const more = REACH / gap;
      const span = rulerSpan(first - more, last + more, options.labelEvery ?? 5, options);
      const at = place.get();
      ready = [span.from, span.to];
      base = Math.round(at / gap);
      tape.dataset.base = String(base);
      tape.style.setProperty("--base", String(base));
      lay(strips.minor, span.from, span.to);
      lay(strips.major, span.majorFrom, span.majorTo);
      layLabels(span.labels);
      place.set(at);
    },
  };
  return self;
}

/** The first and the last mark of a strip, `0` when it does not say. */
const marksOf = ({ dataset }: HTMLElement): readonly [number, number] => [
  Number(dataset.from) || 0,
  Number(dataset.to) || 0,
];

/** The distance of two marks: the strip is as wide as its marks and one line. `0` when it cannot be told. */
const gapOf = (strip: HTMLElement): number => {
  const marks = Number(strip.dataset.to) - Number(strip.dataset.from);
  if (!(marks > 0)) return 0;
  const look = getComputedStyle(strip);
  const line = parseFloat(look.getPropertyValue("--ruler-line")) || 0;
  return (parseFloat(look.width) - line) / marks;
};
