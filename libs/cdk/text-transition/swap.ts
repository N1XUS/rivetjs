// `swapText`: the old text leaves while the new one arrives, as a whole, word by word or letter by letter.
// - A recipe is plain data (`TextAnimation`); the presets are recipes too. `roll` alone moves whole rows: the old and the new
//   letter with the same number travel together, so no gap opens between them and they never overlap.
// - `share`: letters both texts have go on to their new places, the rest changes around them. How is passed in (`sharedLetters`,
//   shared.ts), so nobody else pays for it.
// - Interruptible at any moment: the next swap reads where every unit is on screen and leaves from there.
// - Ends as plain text (stage.ts).
import { animateAfter } from "../gestures/wait.ts";
import { isFalling } from "./number.ts";
import { changesAtOnce, openStage, readText, textNodeOf, widthOf, writeText, type Stage } from "./stage.ts";

/** Where a new unit comes from. The old one leaves to the opposite side. */
export interface TextAnimationStart {
  /** Vertical offset: a number is `em`, a string any CSS length. Negative: from above. @default 0 */
  y?: number | string;
  /** Blur in px. @default 0 */
  blur?: number;
  /** @default 1 */
  scale?: number;
}

export interface TextAnimation {
  /** What moves as one piece. @default "text" */
  by?: "text" | "word" | "letter";
  /** Delay between neighbouring units, in ms. @default 0 */
  stagger?: number;
  /** The last unit starts at most this much later than the first, in ms: long texts move closer together. @default 640 */
  spread?: number;
  /** Time one unit takes, in ms. @default 320 */
  duration?: number;
  /** When the new text starts, in ms. @default 0, for words and letters 40 */
  delay?: number;
  from?: TextAnimationStart;
  /** How the old text leaves. By default a third quicker than the new one arrives. */
  leave?: { duration?: number; stagger?: number };
  /** With `by: "letter"`: how many letters both texts have to start with for these to stand still. Fewer are chance. @default 1 */
  keep?: number;
  /**
   * With `by: "letter"`: letters both texts have go to their new places, wherever they are, and the others change around them. Take it
   * from `sharedLetters`.
   */
  share?: LetterSharing;
}

/** How a unit of a text looks, as computed styles. */
export type UnitState = Record<"opacity" | "filter" | "transform", string>;

/** The middle of a unit, in px from the start edge and the top of the text. */
export interface UnitPlace {
  x: number;
  y: number;
}

/** What `swapText` asks when letters go on from one text to the next. */
export interface LetterSharing {
  /** The longest time a letter takes to its new place, in ms. */
  readonly duration: number;
  /** `false`: letters that hang together, the text moves as a whole. */
  canSplit(text: string): boolean;
  /** Which letters go on: index in `to` to index in `from`. */
  pair(from: readonly string[], to: readonly string[]): Map<number, number>;
  /** Where the units are seen now. */
  placesOf(units: readonly HTMLElement[]): UnitPlace[];
  /** Moves the paired units from where the old ones were (`from`, `seen` when a change was under way). */
  move(units: readonly HTMLElement[], pairs: ReadonlyMap<number, number>, from: readonly UnitPlace[], seen: readonly UnitState[] | undefined): Animation[];
}

export type TextAnimationName = "blur" | "letters" | "status" | "roll" | "pop";

export interface SwapTextOptions {
  /** A preset or your own recipe. @default "blur" */
  animation?: TextAnimationName | TextAnimation;
  /** The element has a width of its own, whatever the text: nothing is measured for it, and it is not animated. @default false */
  hasOwnWidth?: boolean;
}

/** The presets as recipes: copy one and change it. `roll` also moves by whole rows, which a recipe of your own cannot. */
export const TEXT_ANIMATIONS: Readonly<Record<TextAnimationName, TextAnimation>> = {
  blur: { by: "text", stagger: 0, duration: 320, from: { y: 0.5, blur: 4, scale: 1 } },
  letters: { by: "letter", stagger: 24, duration: 380, from: { y: 0.45, blur: 6, scale: 1 } },
  status: { by: "letter", stagger: 11, duration: 300, delay: 100, from: { y: 0.6, blur: 3, scale: 1 }, leave: { duration: 110, stagger: 3 } },
  roll: { by: "letter", stagger: 14, duration: 460 },
  pop: { by: "word", stagger: 60, duration: 320, from: { y: 0, blur: 2, scale: 0.7 } },
};

const ARRIVE = "cubic-bezier(.22, 1, .36, 1)";
const LEAVE = "cubic-bezier(.4, 0, 1, 1)";
const ROLL = "cubic-bezier(.45, .05, .15, 1)";
const SHRINK = "cubic-bezier(.4, 0, .2, 1)";

/** Longer texts move word by word. */
const MAX_LETTERS = 48;
/** The last unit starts at most this much later than the first, in ms. */
const MAX_SPREAD = 640;
/** Longest time the box takes to widen, in ms. */
const MAX_WIDEN = 520;
/** Texts still leaving at the same time. */
const MAX_LEAVING = 3;

/** Right-to-left text moves as a whole: split into boxes it would lose its joined letters and its order. */
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;

/**
 * Reads from left to right as a whole, also in a right-to-left line: letters (with numbers after them), or a number with letters right
 * at it. "640 Mbps" is "Mbps 640" there and "Done!" is "!Done": boxes in a row would stand in another order than the text.
 */
const RUNS_RIGHT = /^(\d+([.,:/\u00a0\u202f+-]\d+)*)?(\p{L}(.*[\p{L}\p{N}])?)?$/su;

interface Layer {
  readonly node: HTMLElement;
  readonly units: HTMLElement[];
  running: Animation[];
  arrived: boolean;
}

interface Swap {
  readonly stage: Stage;
  now: Layer;
  leaving: Layer[];
  width: Animation | undefined;
}

const swaps = new WeakMap<HTMLElement, Swap>();
let graphemes: Intl.Segmenter | undefined;

function split(text: string, by: TextAnimation["by"]): string[] {
  if (by === "word") return text.split(/(?<=\s)(?=\S)/);
  if (by !== "letter") return [text];
  graphemes ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(graphemes.segment(text), (part) => part.segment);
}

/** How far each part of the text on one line reaches. A box of its own does not know the letter after it: "AV" would stand wider apart. */
function advancesOf(element: HTMLElement, parts: string[]): string[] {
  const range = element.ownerDocument.createRange();
  const node = textNodeOf(element);
  // Rects carry the page's transforms, a width must not.
  const scale = element.getBoundingClientRect().width / widthOf(element) || 1;
  range.selectNodeContents(node);
  const { left } = range.getBoundingClientRect();
  let at = 0;
  let edge = 0;
  return parts.map((part) => {
    range.setStart(node, at);
    range.setEnd(node, (at += part.length));
    // Browsers cut widths to 1/64 px. Cut here, the rest goes to the next part and nothing adds up.
    const start = edge;
    edge = Math.round(((range.getBoundingClientRect().right - left) / scale) * 64) / 64;
    return `${edge - start}px`;
  });
}

/** One text as units. `isWide`: the text fills its element (a block, several lines), so it keeps the element's alignment. */
function layerOf(stage: Stage, text: string, by: TextAnimation["by"], isWide: boolean, advances?: string[]): Layer {
  const node = stage.node.ownerDocument.createElement("span");
  const look = getComputedStyle(stage.node);
  const isRtl = look.direction === "rtl";
  // Boxes in a row follow the direction of their parent: Latin letters in a right-to-left page have to be told their own.
  const own = isRtl && by !== "text" ? `;direction:ltr${isWide && look.textAlign === "start" ? ";text-align:right" : ""}` : "";
  node.style.cssText = isWide
    ? `position:absolute;inset:0${own}`
    : `position:absolute;top:0;${isRtl ? "right" : "left"}:0;width:max-content;white-space:nowrap;text-align:start${own}`;
  const units = split(text, by).map((part, i) => {
    const unit = node.ownerDocument.createElement("span");
    unit.textContent = part;
    unit.style.cssText = by === "text" ? "display:block" : "display:inline-block;white-space:pre";
    if (advances) unit.style.width = advances[i]!;
    return unit;
  });
  node.append(...units);
  stage.node.append(node);
  return { node, units, running: [], arrived: false };
}

const length = (value: number | string): string => (typeof value === "number" ? `${value}em` : value);

const isOneLine = (element: HTMLElement): boolean => {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(textNodeOf(element));
  const tops = new Set(Array.from(range.getClientRects(), (box) => Math.round(box.top)));
  return tops.size <= 1;
};

/**
 * Changes the text of `element` to `text`. The element holds the text alone (no padding, no other children) and carries the
 * final text from the first frame on. Call it again at any time: the motion continues from what is on screen.
 */
export function swapText(element: HTMLElement, text: string, options: SwapTextOptions = {}): void {
  const old = readText(element);
  if (old === text) return;
  if (changesAtOnce(element)) {
    stopTextSwap(element);
    writeText(element, text);
    return;
  }
  const name = options.animation ?? "blur";
  const recipe = typeof name === "string" ? TEXT_ANIMATIONS[name] : name;
  const rolls = name === "roll";
  // A count inside a sentence: only the digits change. The rest stays, also while it is still arriving.
  const isCount = old.replace(/\d/g, "0") === text.replace(/\d/g, "0");
  // A number that gets smaller comes from the other side.
  const side = isFalling(old, text) ? -1 : 1;
  const running = swaps.get(element);
  if (running && isCount && !rolls) {
    const parts = split(text, "letter");
    if (parts.length === running.now.units.length) {
      writeText(element, text);
      running.now.units.forEach((unit, i) => {
        if (unit.textContent === parts[i]) return;
        unit.textContent = parts[i]!;
        unit.style.width = "";
      });
      return;
    }
  }
  const { duration = 320, from = {} } = recipe;
  const { y = 0, blur = 0, scale = 1 } = from;
  const share = isCount ? undefined : recipe.share;

  // Read: where everything is now.
  let swap = swaps.get(element);
  let oneLine = swap !== undefined || isOneLine(element);
  const stage = swap?.stage ?? openStage(element);
  const startWidth = widthOf(element);
  const seen = swap?.now.units.map(stateOf);
  const seenLeaving = swap?.leaving.map((layer) => layer.units.map(stateOf));
  const seenPlaces = swap && share?.placesOf(swap.now.units);

  // Only what is cut into parts is measured.
  const canCut = oneLine && (recipe.by ?? "text") !== "text" && !RIGHT_TO_LEFT.test(old + text);
  const measure = (part: string, by: TextAnimation["by"]): string[] => advancesOf(element, split(part, by));
  const cut = recipe.by === "letter" && Math.max(old.length, text.length) > MAX_LETTERS ? "word" : recipe.by;
  const oldAdvances = canCut && !swap ? measure(old, cut) : undefined;

  // The final text goes in, then its size is known.
  swap?.width?.cancel();
  stage.restore("white-space");
  writeText(element, text);
  oneLine &&= isOneLine(element);
  const endWidth = widthOf(element);
  const isWide = !oneLine || options.hasOwnWidth === true || Math.abs(startWidth - endWidth) < 0.5;
  let by = recipe.by ?? "text";
  if (!oneLine || RIGHT_TO_LEFT.test(old + text) || share?.canSplit(old + text) === false) by = "text";
  else if (by !== "text" && getComputedStyle(element).direction === "rtl" && !(RUNS_RIGHT.test(old) && RUNS_RIGHT.test(text))) by = "text";
  else by = cut ?? "text";
  if (oneLine) element.style.whiteSpace = "nowrap";

  const isCut = canCut && by === cut;
  const advances = isCut ? measure(text, by) : undefined;
  const out = swap?.now ?? layerOf(stage, old, by, isWide, isCut ? oldAdvances : undefined);
  const come = layerOf(stage, text, by, isWide, advances);
  if (!swap) swaps.set(element, (swap = { stage, now: come, leaving: [], width: undefined }));
  const earlier = swap.leaving;
  swap.now = come;
  stage.node.style.overflow = rolls ? "clip" : "";
  stage.node.style.mask = rolls ? "linear-gradient(transparent, #000 18%, #000 82%, transparent)" : "";

  // Letters that go on: new place -> old place.
  const pairs = (by === "letter" && share?.pair(textsOf(out), textsOf(come))) || new Map<number, number>();
  const taken = new Set(pairs.values());
  // Letters both texts start with stay where they are, also under way when they have arrived.
  let same = 0;
  if (!pairs.size && by === "letter" && !(rolls && seen) && edgeOf(out) === edgeOf(come))
    while (
      same < out.units.length &&
      same < come.units.length &&
      out.units[same]!.textContent === come.units[same]!.textContent &&
      (!seen || isAtRest(seen[same]!))
    )
      same++;
  if (same < (recipe.keep ?? 1)) same = 0;
  const stays = (i: number): boolean => i < same || (isCount && !rolls && by === "letter" && out.units[i]?.textContent === come.units[i]?.textContent);
  out.units.forEach((unit, i) => {
    if (stays(i) || taken.has(i)) unit.style.visibility = "hidden";
  });

  const count = Math.max(out.units.length, come.units.length) - (pairs.size || same);
  const stagger = Math.min(recipe.stagger ?? 0, (recipe.spread ?? MAX_SPREAD) / Math.max(1, count));
  // Beside letters that travel the others go half as far.
  const away = (end: 1 | -1): UnitState => ({
    opacity: "0",
    filter: `blur(${blur}px)`,
    transform: `translateY(calc(${length(y)} * ${pairs.size ? (end * side) / 2 : end * side})) scale(${scale})`,
  });

  if (rolls) {
    // All rows of a column travel the same way with the same timing. The new row joins after the last one in sight, so a column that
    // turns round halfway shows no row twice; the place it takes may still hold a row that is out of sight, and that one is done.
    const height = (come.units[0]?.offsetHeight ?? 0) - 0.5;
    const rows = (seen ? [seen, ...seenLeaving!] : []).map((layer) => layer.map((state) => rowOffset(state.transform) * side));
    const offsetAt = (i: number): number => {
      const inSight = rows.flatMap((row) => row[Math.min(i, row.length - 1)] ?? []).filter((offset) => Math.abs(offset) < height);
      return inSight.length ? side * Math.max(...inSight) : 0;
    };
    if (seen)
      [out, ...earlier].forEach((layer, n) =>
        layer.units.forEach((unit, i) => {
          if (rows[n]![i]! >= height) unit.style.visibility = "hidden";
        }),
      );
    const travel = (layer: Layer, startOf: (i: number) => string): void =>
      play(
        layer,
        layer.units.map((unit, i) => {
          if (i < same) return undefined;
          const start = startOf(i);
          const frames = [{ transform: `translateY(${start})` }, { transform: `translateY(calc(${start} - ${side * 100}% - ${offsetAt(i)}px))` }];
          return animateAfter(unit, (i - same) * stagger, frames, { duration, easing: ROLL, fill: "both" });
        }),
      );
    earlier.forEach((layer, n) => travel(layer, (i) => `${rowOffset(seenLeaving![n]![i]!.transform)}px`));
    travel(out, (i) => `${seen ? rowOffset(seen[i]!.transform) : 0}px`);
    travel(come, (i) => `calc(${side * 100}% + ${offsetAt(i)}px)`);
  } else {
    const ways = pairs.size ? share!.move(come.units, pairs, seenPlaces ?? share!.placesOf(out.units), seen) : [];
    let gone = 0;
    let fresh = 0;
    play(
      out,
      out.units.map((unit, i) =>
        stays(i) || taken.has(i)
          ? undefined
          : animateAfter(
              unit,
              (pairs.size ? gone++ : i - same) * Math.min(stagger, recipe.leave?.stagger ?? stagger * 0.6),
              [seen?.[i] ?? REST, away(-1)] as unknown as Keyframe[],
              { duration: recipe.leave?.duration ?? duration * 0.65, easing: LEAVE, fill: "both" },
            ),
      ),
    );
    const lead = recipe.delay ?? (by === "text" ? 0 : 40);
    play(come, [
      ...ways,
      ...come.units.map((unit, i) =>
        stays(i) || pairs.has(i)
          ? undefined
          : animateAfter(unit, lead + (pairs.size ? fresh++ : i - same) * stagger, [away(1), REST] as unknown as Keyframe[], {
              duration,
              easing: ARRIVE,
              fill: "both",
            }),
      ),
    ]);
  }

  swap.leaving = [...earlier, out];
  for (const layer of swap.leaving.splice(0, Math.max(0, swap.leaving.length - MAX_LEAVING))) removeLayer(layer);

  swap.width = undefined;
  if (!isWide) {
    const total = Math.max(pairs.size && share!.duration, (recipe.delay ?? 0) + duration + count * stagger);
    const shrinks = endWidth < startWidth;
    // Letters leave before a shorter text pulls the edge in.
    swap.width = animateAfter(element, shrinks ? total * 0.35 : 0, [{ width: `${startWidth}px` }, { width: `${endWidth}px` }], {
      duration: shrinks ? total * 0.6 : Math.min(MAX_WIDEN, total),
      easing: shrinks ? SHRINK : ARRIVE,
      fill: "backwards",
    });
  }

  for (const layer of swap.leaving) whenDone(layer, layer.running, () => leave(element, layer));
  whenDone(come, swap.width ? [...come.running, swap.width] : come.running, () => {
    come.arrived = true;
    settle(element);
  });
}

const REST: UnitState = { opacity: "1", filter: "blur(0px)", transform: "translateY(0px)" };

function stateOf(unit: HTMLElement): UnitState {
  const { opacity, filter, transform } = getComputedStyle(unit);
  return { opacity, filter: filter === "none" ? "blur(0px)" : filter, transform };
}

const isAtRest = (state: UnitState): boolean => state.opacity === "1" && new DOMMatrixReadOnly(state.transform).isIdentity;

/** Where the first unit starts in the stage. */
const edgeOf = ({ node, units }: Layer): number => node.offsetLeft + (units[0]?.offsetLeft ?? 0);

const textsOf = (layer: Layer): string[] => layer.units.map((unit) => unit.textContent!);

/** Vertical offset in px of a computed transform. */
const rowOffset = (transform: string): number => (transform.startsWith("matrix") ? new DOMMatrixReadOnly(transform).m42 : 0);

/** Hands a layer its new animations, then ends the old ones: no frame without either. */
function play(layer: Layer, animations: (Animation | undefined)[]): void {
  const before = layer.running;
  layer.running = animations.filter((animation) => animation !== undefined);
  for (const animation of before) animation.cancel();
}

/** Calls `then` when `animations` have ended and the layer was not given others in between. */
function whenDone(layer: Layer, animations: Animation[], then: () => void): void {
  const { running } = layer;
  void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (layer.running === running) then();
  });
}

function leave(element: HTMLElement, layer: Layer): void {
  const swap = swaps.get(element);
  const at = swap?.leaving.indexOf(layer) ?? -1;
  if (at < 0) return;
  swap!.leaving.splice(at, 1);
  removeLayer(layer);
  settle(element);
}

function settle(element: HTMLElement): void {
  const swap = swaps.get(element);
  if (swap?.now.arrived && !swap.leaving.length) stopTextSwap(element);
}

function removeLayer(layer: Layer): void {
  play(layer, []);
  layer.node.remove();
}

/** Ends a running swap: the final text stands there at once. Call it when the element goes away. */
export function stopTextSwap(element: HTMLElement): void {
  const swap = swaps.get(element);
  if (!swap) return;
  swaps.delete(element);
  swap.width?.cancel();
  for (const layer of [swap.now, ...swap.leaving]) removeLayer(layer);
  swap.stage.close();
}
