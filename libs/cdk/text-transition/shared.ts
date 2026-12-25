// Shared letters: which letters of the old text go on in the new one, and the way they take. `swapText` does not import this file, it
// gets `sharedLetters` as its `animation`: a page that does not choose it does not load it.
import type { LetterSharing, TextAnimation, UnitPlace } from "./swap.ts";

/**
 * Pairs equal pieces of two texts: `result.get(newIndex)` is the index in `from`. The longest run in the same order comes first, then
 * what is left over, nearest first. Case counts, spaces are never paired.
 */
export function pairLetters(from: readonly string[], to: readonly string[]): Map<number, number> {
  const fits = (i: number, j: number): boolean => from[i] === to[j] && from[i]!.trim() !== "";
  // A pair is worth a little less the further it has to go.
  const worth = (i: number, j: number): number => 1 - Math.abs(i - j) * 0.001;
  const best = Array.from({ length: from.length + 1 }, () => new Float64Array(to.length + 1));
  for (let i = from.length - 1; i >= 0; i--)
    for (let j = to.length - 1; j >= 0; j--) best[i]![j] = Math.max(best[i + 1]![j]!, best[i]![j + 1]!, fits(i, j) ? worth(i, j) + best[i + 1]![j + 1]! : 0);
  const pairs = new Map<number, number>();
  const used = new Set<number>();
  const pair = (i: number, j: number): void => {
    pairs.set(j, i);
    used.add(i);
  };
  for (let i = 0, j = 0; i < from.length && j < to.length;) {
    if (fits(i, j) && best[i]![j] === worth(i, j) + best[i + 1]![j + 1]!) pair(i++, j++);
    else if (best[i + 1]![j]! >= best[i]![j + 1]!) i++;
    else j++;
  }
  to.forEach((_, j) => {
    if (pairs.has(j)) return;
    let nearest = -1;
    from.forEach((_, i) => {
      if (!used.has(i) && fits(i, j) && (nearest < 0 || Math.abs(i - j) < Math.abs(nearest - j))) nearest = i;
    });
    if (nearest >= 0) pair(nearest, j);
  });
  return pairs;
}

/** Scripts whose letters hang together: they cannot go separate ways. Arabic and its relatives move whole in `swapText` anyway. */
const JOINED = /[\u0900-\u0dff\u1800-\u18af]/;

/** Time a letter travels, in ms: nine tenths of the way take 200. */
const TRAVEL = 460;
const FRAMES = 28;
/** How far one of two letters that pass each other steps aside, in em: 3 px at 16 px. */
const ASIDE = 0.1875;

/** Part of the way that is left at each frame: a spring with a small overshoot. */
const left = (u: number): number => {
  const t = (u * TRAVEL) / 1000;
  return Math.exp(-13 * t) * (Math.cos(9 * t) + (13 / 9) * Math.sin(9 * t));
};

/** Does the letter that goes to `index` pass another one that also goes on? */
function passes(pairs: ReadonlyMap<number, number>, index: number): boolean {
  const from = pairs.get(index)!;
  for (const [to, other] of pairs) if ((other - from) * (to - index) < 0) return true;
  return false;
}

/**
 * Keyframes from `x`, `y` px beside its place to its place. Of two that pass each other the one that goes right goes over the line, the
 * other one under it.
 */
const wayOf = (x: number, y: number, isPassing: boolean): Keyframe[] =>
  Array.from({ length: FRAMES + 1 }, (_, n) => {
    const rest = n === FRAMES ? 0 : left(n / FRAMES);
    // Back on the line after half the time.
    const aside = (isPassing ? Math.sign(x) : 0) * ASIDE * Math.sin(Math.PI * Math.min(1, n / FRAMES / 0.52)) ** 2;
    return { transform: `translate(${(x * rest).toFixed(2)}px, calc(${(y * rest).toFixed(2)}px + ${aside.toFixed(3)}em))` };
  });

/** Page transforms are taken out. */
function placesOf(units: readonly HTMLElement[]): UnitPlace[] {
  const stage = units[0]?.parentElement?.parentElement;
  if (!stage) return [];
  const box = stage.getBoundingClientRect();
  const zoom = box.width / stage.offsetWidth || 1;
  const edge = getComputedStyle(stage).direction === "rtl" ? box.right : box.left;
  return units.map((unit) => {
    const own = unit.getBoundingClientRect();
    return { x: (own.left + own.width / 2 - edge) / zoom, y: (own.top + own.height / 2 - box.top) / zoom };
  });
}

const share: LetterSharing = {
  duration: TRAVEL,
  canSplit: (text) => !JOINED.test(text),
  pair: pairLetters,
  placesOf,
  // From the place, height and opacity they have to their new place.
  move(units, pairs, from, seen) {
    const to = placesOf(units);
    return [...pairs].flatMap(([j, i]) => {
      const unit = units[j]!;
      const x = from[i]!.x - to[j]!.x;
      const y = from[i]!.y - to[j]!.y;
      const isPassing = passes(pairs, j);
      unit.style.position = "relative";
      unit.style.zIndex = "1";
      const list: Animation[] = [];
      if (isPassing || Math.abs(x) > 0.1 || Math.abs(y) > 0.1) list.push(unit.animate(wayOf(x, y, isPassing), { duration: TRAVEL, fill: "backwards" }));
      const { opacity = "1", filter = "none" } = seen?.[i] ?? {};
      if (Number(opacity) < 0.98) list.push(unit.animate({ opacity: [opacity, "1"], filter: [filter, "blur(0px)"] }, { duration: 120 }));
      return list;
    });
  },
};

/**
 * An `animation` for `swapText`: letters both texts have travel to their new places, the others change around them. A recipe like any
 * other: `{ ...sharedLetters, duration: 260 }`.
 */
export const sharedLetters: TextAnimation = {
  by: "letter",
  stagger: 13,
  spread: 120,
  duration: 200,
  from: { y: 0.5, blur: 3, scale: 1 },
  leave: { duration: 120 },
  share,
};
