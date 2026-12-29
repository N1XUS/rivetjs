// The title of a calendar when the month changes: the word of the month goes up and the next one comes from below, the year stays and only
// its changed digits turn. Back in time everything goes the other way, as a number does that gets smaller. It starts one picture after the months, so the first frame of a page change has less to do.
import { reducesMotion, waitFirst } from "../gestures/index.tsx";
import { isFalling } from "../text-transition/number.ts";
import { sharedLetters, stopTextSwap, swapText, type TextAnimation } from "../text-transition/index.tsx";

const hasWord = (text: string): boolean => /\p{L}/u.test(text);
const isDigit = (text: string): boolean => /\p{Nd}/u.test(text);

/** Digits go on where they stand in their number, counted from the end: 2026 and 2027 share three. */
function pairDigits(from: readonly string[], to: readonly string[]): Map<number, number> {
  const pairs = new Map<number, number>();
  const runs = (parts: readonly string[]): number[][] => {
    const all: number[][] = [];
    parts.forEach((part, i) => {
      if (!isDigit(part)) return;
      if (i > 0 && isDigit(parts[i - 1]!)) all.at(-1)!.push(i);
      else all.push([i]);
    });
    return all;
  };
  const old = runs(from);
  runs(to).forEach((run, n) => {
    const before = old[n];
    if (!before) return;
    for (let k = 1; k <= Math.min(run.length, before.length); k++) {
      const i = run.at(-k)!;
      const j = before.at(-k)!;
      if (to[i] === from[j]) pairs.set(i, j);
    }
  });
  return pairs;
}

/** The year and what stands beside the title go the same way at the same time: neither runs over the other. */
const slide = (element: Element, x: number, wait: number, composite: CompositeOperation = "replace"): Animation => {
  const [frames, timing] = waitFirst([{ transform: `translateX(${x}px)`, easing: "cubic-bezier(.22, 1, .36, 1)" }, { transform: "none" }], 240, wait);
  return element.animate(frames, { ...timing, composite });
};

/** "September 2026" to "2026": the word is gone before the year takes its place. */
const waitOf = (old: string, text: string): number => (hasWord(old) && !hasWord(text) ? 60 : 0);

const recipe = (old: string, text: string, side: 1 | -1): TextAnimation => ({
  by: "letter",
  stagger: 0,
  duration: 160,
  // The old word is almost gone before the new one is there: they stand in the same place. Where only the year stood ("2026" to
  // "May 2026") the word waits until the year has made room, and the other way round it is gone before the year comes.
  delay: hasWord(old) ? 90 : 120,
  // Beside shared digits the others go half as far (`swapText`): 7 px of 14 px text either way.
  from: { y: side * (isDigit(text) ? 1 : 0.5) },
  leave: { duration: hasWord(text) ? 110 : 70 },
  share: {
    ...sharedLetters.share!,
    duration: 300,
    pair: pairDigits,
    move(units, pairs, from, seen) {
      const to = sharedLetters.share!.placesOf(units);
      return [...pairs].flatMap(([j, i]) => {
        const x = from[i]!.x - to[j]!.x;
        const { opacity = "1", filter = "none" } = seen?.[i] ?? {};
        return [
          ...(Math.abs(x) > 0.1 ? [slide(units[j]!, x, waitOf(old, text))] : []),
          ...(Number(opacity) < 0.98 ? [units[j]!.animate({ opacity: [opacity, "1"], filter: [filter, "blur(0px)"] }, { duration: 120 })] : []),
        ];
      });
    },
  },
});

const textNode = (element: Element): Text | undefined => [...element.childNodes].find((node): node is Text => node.nodeType === 3);

export interface Titles {
  /** Reads what the titles say, of those not known yet: with the first press on a cold page they say the new month a moment later. */
  note(): void;
  /** The new titles are in, the page is laid out: where what stands beside them comes to lie. */
  read(scale: number): void;
  /** The framework has written the new titles: they keep the old words for one more picture, then change. */
  change(isBack: boolean, isAnimated: boolean): void;
  /** New words wait for their picture. */
  readonly isChanging: boolean;
  destroy(): void;
}

export function titles(root: () => HTMLElement | null, selector: string): Titles {
  const shown = new Map<HTMLElement, string>();
  const next = new Map<HTMLElement, string>();
  const places = new Map<HTMLElement, number>();
  let scale = 1;
  let frame = 0;
  let isEarlier = false;
  const all = (): HTMLElement[] => [...(root()?.querySelectorAll<HTMLElement>(selector) ?? [])];

  const turn = (): void => {
    // What stands beside the title goes along.
    const ways = [...next.keys()].map((element) => {
      const place = places.get(element);
      return place === undefined ? 0 : (element.nextElementSibling!.getBoundingClientRect().left - place) / scale;
    });
    places.clear();
    [...next].forEach(([element, text], i) => {
      if (!element.isConnected) return;
      // Time decides, also where the number alone would say something else: December is 12, January is 1. `swapText` turns a text round by
      // itself when only its number got smaller.
      const old = shown.get(element) ?? "";
      const side = isEarlier === isFalling(old, text) ? 1 : -1;
      swapText(element, text, { animation: recipe(old, text, side), hasOwnWidth: true });
      shown.set(element, text);
      const way = ways[i]!;
      const beside = element.nextElementSibling;
      if (beside && Math.abs(way) > 0.5) slide(beside, way, waitOf(old, text), "add");
    });
    next.clear();
  };

  return {
    note() {
      for (const element of all()) if (!shown.has(element)) shown.set(element, textNode(element)?.data ?? "");
    },
    read(isScale) {
      scale = isScale;
      places.clear();
      for (const element of all()) {
        const beside = element.nextElementSibling;
        if (beside && textNode(element)?.data !== shown.get(element)) places.set(element, beside.getBoundingClientRect().left);
      }
    },
    change(isBack, isAnimated) {
      isEarlier = isBack;
      for (const element of all()) {
        const node = textNode(element);
        if (!node) continue;
        const text = node.data;
        const old = shown.get(element);
        if (old === undefined || old === text || !isAnimated || reducesMotion()) {
          next.delete(element);
          shown.set(element, text);
          continue;
        }
        node.data = old;
        next.set(element, text);
      }
      cancelAnimationFrame(frame);
      if (next.size) frame = requestAnimationFrame(() => (frame = requestAnimationFrame(turn)));
    },
    get isChanging() {
      return next.size > 0;
    },
    destroy() {
      cancelAnimationFrame(frame);
      for (const [element, text] of next) {
        const node = textNode(element);
        if (node) node.data = text;
      }
      for (const element of shown.keys()) stopTextSwap(element);
    },
  };
}
