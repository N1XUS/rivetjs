// `@rivetjs/cdk/list-motion/fold`: a row of tags that never gets a second line. Those without room lie folded into a counter at the start;
// CSS alone decides which (see `CLAUDE.md`), this module only moves what changed. Rivet-authored.
import { reducesMotion } from "../gestures/utils.ts";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { atOnce } from "./follow.ts";
import { isBrowser } from "./page.ts";

/** What the motion of one row can be told. */
export interface FoldMotionOptions {
  /** Everything is in its new place at once. */
  readonly isDisabled?: boolean | undefined;
}

/** Moves the tags of one row, for as long as the row is on the page. */
export interface FoldMotionController {
  /** Call it right before tags come, go or change their order. */
  before(): void;
  /** Ends what is moving, with everything in its place. */
  finish(): void;
  /** Ends the motion for good, when the row leaves the page. */
  destroy(): void;
}

/** A stretch of the row, in pixels from its start: the left end, or the right one where text runs that way. */
interface Stretch {
  /** Where it begins. */
  readonly start: number;
  /** Where it ends, never before the beginning. */
  readonly end: number;
}

/** One tag as the page has it now. */
interface Tag {
  /** Takes the room in the row and never moves itself, so it can be measured at any time. */
  readonly place: HTMLElement;
  /** The outer window of the tag: cuts it off at its end. */
  readonly tag: HTMLElement;
  /** The room it has, also while it is folded. */
  readonly room: Stretch;
  /** How far below the visible line it stands. */
  readonly below: number;
  /** Where its upper edge is on the screen. */
  readonly top: number;
  /** What a person sees of it: its room, or the counter it is folded into. */
  readonly seen: Stretch;
}

/** The counter as the page has it now. */
interface Count {
  /** The box with the number, one of many: each tag brings its own. */
  readonly element: HTMLElement;
  /** Tells whether the same box is still in charge after the change. */
  readonly text: string;
  /** Where it stands in the row. */
  readonly room: Stretch;
}

/** A row before or after a change. */
interface Picture {
  /** Tags in their order, the oldest first. */
  readonly tags: ReadonlyMap<string, Tag>;
  /** The counter, when something is folded. */
  readonly count: Count | undefined;
  /** Where the next tag would begin. */
  readonly next: number;
  /** Room between the newest tag and the next one. */
  readonly gap: number;
  /** The words typed behind the tags, with the room they take. */
  readonly typed: Stretch | undefined;
}

const DURATION = 360;
/** Fast at first and never past its goal. All edges share it, so nothing can run into its neighbour on the way. */
const EASING = "cubic-bezier(.22, 1, .36, 1)";
const WORDS_LEAVE = 90;
const WORDS_COME = 140;
const WAIT = 60;
/** By then the digits of the counter stand still. */
const DIGITS_REST = 900;

const NOTHING: Stretch = { start: 0, end: 0 };
const isSame = (a: Stretch, b: Stretch): boolean => Math.abs(a.start - b.start) < 0.5 && Math.abs(a.end - b.end) < 0.5;
/** Numbers that roll now, with what the app keeps in them: that stays live meanwhile and comes back afterwards. */
const rolling = new WeakMap<HTMLElement, readonly Node[]>();
/** The words of a counter as the app has them, also while its number rolls. */
const wordsOf = (count: HTMLElement): string => {
  const number = inside(count, "number");
  const kept = number && rolling.get(number);
  return kept ? kept.map((node) => node.textContent).join("") : (count.textContent ?? "");
};
const inside = (element: Element, name: string): HTMLElement | null => element.querySelector<HTMLElement>(`[data-fold-${name}]`);

/** Width of words as the field writes them. */
function widthOf(field: HTMLInputElement): number {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  const { font, letterSpacing } = getComputedStyle(field);
  pen.font = font;
  if (letterSpacing !== "normal") pen.letterSpacing = letterSpacing;
  return pen.measureText(field.value).width;
}

/** The box the tags stand in: the row, or the field around it when the row has no box of its own (`display: contents`, or nothing chosen yet). */
const frameOf = (row: HTMLElement): HTMLElement => (row.getClientRects().length ? row : row.parentElement!);

/** Turns places on the screen into places in the row. */
function rulerOf(row: HTMLElement): { read(element: Element): Stretch; scale: number } {
  const frame = frameOf(row);
  const box = frame.getBoundingClientRect();
  const scale = box.height / frame.offsetHeight || 1;
  const isReversed = getComputedStyle(row).direction === "rtl";
  return {
    read(element) {
      const { left, right } = element.getBoundingClientRect();
      return isReversed
        ? { start: (box.right - right) / scale, end: (box.right - left) / scale }
        : { start: (left - box.left) / scale, end: (right - box.left) / scale };
    },
    scale,
  };
}

/** Where the typed words stand, so that a tag can grow around them. */
function typedIn(row: HTMLElement, next: number): Stretch | undefined {
  const field = row.nextElementSibling;
  if (!(field instanceof HTMLInputElement) || !field.value) return undefined;
  const start = next + (parseFloat(getComputedStyle(field).paddingInlineStart) || 0);
  return { start, end: start + widthOf(field) };
}

/** Reads the whole row once. Only elements that never move are measured, so it works in the middle of a motion too. */
function look(row: HTMLElement): Picture {
  const ruler = rulerOf(row);
  const places = [...row.querySelectorAll<HTMLElement>("[data-fold-item]:not([hidden])")];
  const tops = places.map((place) => place.getBoundingClientRect().top);
  // `hidden`: the runtime keeps what was pressed by the first click of a page for one more frame.
  // The newest tag is always on the visible line.
  const lines = tops.map((top) => (top - tops.at(-1)!) / ruler.scale);
  const folded = lines.filter((below) => below > 1).length;
  const element = folded ? inside(places[folded - 1]!, "count") : null;
  const count = element ? { element, text: wordsOf(element), room: ruler.read(element) } : undefined;
  const tags = new Map<string, Tag>();
  places.forEach((place, index) => {
    const room = ruler.read(place);
    const width = room.end - room.start;
    const isFolded = index < folded;
    const goal = count?.room ?? NOTHING;
    const seen = isFolded ? { start: goal.start, end: Math.min(goal.end, goal.start + width) } : room;
    const tag = inside(place, "tag");
    // A tag that the app draws without our parts just stands where it is.
    if (tag && inside(tag, "body")) tags.set(place.dataset["foldItem"]!, { place, tag, room, below: lines[index]!, top: tops[index]!, seen });
  });
  const field = row.nextElementSibling;
  const newest = places.at(-1);
  const next = field ? ruler.read(field).start : newest ? ruler.read(newest).end : ruler.read(row).start;
  const gap = newest ? Math.max(0, next - ruler.read(newest).end) : 0;
  return { tags, count, next, gap, typed: typedIn(row, next) };
}

/** Moves the tags of `row`: it holds one `data-fold-item` per tag, with `data-fold-tag`, `-body`, `-words` and `-count` in it. */
export function attachFoldMotion(row: HTMLElement, options: FoldMotionOptions = {}): FoldMotionController {
  let last: Picture | undefined;
  let running: Animation[] = [];
  const touched = new Set<HTMLElement>();
  const copies = new Set<HTMLElement>();
  const rolls = new Set<HTMLElement>();
  let rollsEnd: ReturnType<typeof setTimeout> | undefined;

  /** Adds one more push to an element. Pushes add up, so a change halfway goes on from the place and the speed there are. */
  const push = (element: HTMLElement, x: number, y = 0): void => {
    if (Math.abs(x) < 0.25 && Math.abs(y) < 0.25) return;
    const from = { translate: `${x}px ${y}px` };
    running.push(element.animate([from, { translate: "0px 0px" }], { duration: DURATION, easing: EASING, composite: "add" }));
  };
  const fade = (element: Element | null, from: number, to: number, duration: number, delay = 0): void => {
    // Waits in its first keyframe: Safari begins an animation with a `delay` late when the page is busy.
    const total = delay + duration;
    const frames = [{ opacity: from }, { opacity: from, offset: delay / total, easing: "ease-out" }, { opacity: to }];
    if (element) running.push(element.animate(frames, { duration: total, fill: from ? "forwards" : "none" }));
  };
  const dress = (element: HTMLElement, styles: Partial<CSSStyleDeclaration>): void => {
    touched.add(element);
    Object.assign(element.style, styles);
  };

  const finish = (): void => {
    const ending = running;
    running = [];
    for (const animation of ending) animation.cancel();
    for (const element of touched) for (const name of ["translate", "overflow", "border-radius", "z-index", "visibility"]) element.style.removeProperty(name);
    touched.clear();
    for (const copy of copies) copy.remove();
    copies.clear();
  };
  /** Gives the numbers back to the app, once their digits stand still. */
  const giveBack = (): void => {
    clearTimeout(rollsEnd);
    for (const number of rolls) {
      stopNumberRoll(number);
      number.replaceChildren(...(rolling.get(number) ?? []));
      rolling.delete(number);
    }
    rolls.clear();
  };

  /** Lets a tag go from one stretch to another. Two windows, one inside the other, cut it at both ends: its corners stay round. */
  const travel = ({ tag, room, below, seen }: Tag, from: Stretch, sign: 1 | -1): void => {
    const body = inside(tag, "body")!;
    dress(tag, { overflow: "clip", borderRadius: getComputedStyle(body).borderRadius });
    const end = seen.end - room.end;
    const start = seen.start - room.start;
    dress(tag, { translate: `${sign * end}px ${-below}px` });
    dress(body, { translate: `${sign * (start - end)}px 0px` });
    push(tag, sign * (from.end - seen.end));
    push(body, sign * (from.start - seen.start - (from.end - seen.end)));
  };

  /** A tag that was taken out closes up between its neighbours. */
  const leave = (tag: Tag, now: Picture, sign: 1 | -1): void => {
    const copy = tag.place.cloneNode(true) as HTMLElement;
    for (const part of [copy, ...copy.querySelectorAll("[id]")]) part.removeAttribute("id");
    copy.removeAttribute("data-fold-item");
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    inside(copy, "count")?.remove();
    const width = tag.room.end - tag.room.start;
    Object.assign(copy.style, { position: "absolute", insetInlineStart: "0", top: "0", margin: "0", width: `${width}px`, maxWidth: "none" });
    row.append(copy);
    copies.add(copy);
    const gap = laterThan(tag, now)?.start ?? now.next;
    const goal = { start: gap, end: gap };
    const ruler = rulerOf(row);
    const room = ruler.read(copy);
    const below = (copy.getBoundingClientRect().top - tag.top) / ruler.scale;
    travel({ ...tag, tag: inside(copy, "tag")!, room, below, seen: goal }, tag.seen, sign);
    fade(copy, 1, 0, WORDS_LEAVE);
  };

  /** What now stands where the tags after a removed one begin. */
  const laterThan = (gone: Tag, now: Picture): Stretch | undefined => {
    let isPast = false;
    for (const [key, tag] of last!.tags) {
      if (tag === gone) isPast = true;
      else if (isPast && now.tags.has(key)) return now.tags.get(key)!.seen;
    }
    return undefined;
  };

  /** Where a new tag begins: around the typed words when there are some, else as nothing at the place of the next tag. */
  const birthOf = (tag: Tag, was: Picture): Stretch => {
    if (!was.typed) return { start: was.next, end: was.next };
    const words = inside(tag.tag, "words") ?? inside(tag.tag, "body")!.firstElementChild;
    if (!words) return was.typed;
    const { paddingInlineStart, borderInlineStartWidth } = getComputedStyle(words.parentElement!);
    const rim = (parseFloat(paddingInlineStart) || 0) + (parseFloat(borderInlineStartWidth) || 0);
    const start = was.typed.start - rim;
    return { start, end: Math.min(start + tag.room.end - tag.room.start, was.typed.end + rim) };
  };

  /** Hides the counters of the tags folded earlier: they lie under the newest one and would show through while it fades in. */
  const hideOlderCounts = (now: Count): void => {
    for (const count of row.querySelectorAll<HTMLElement>("[data-fold-count]")) if (count !== now.element) dress(count, { visibility: "hidden" });
  };

  const changeCount = (was: Count | undefined, now: Count | undefined): void => {
    if (now) {
      dress(now.element, { zIndex: "9", visibility: "" });
      hideOlderCounts(now);
    }
    if (now && !was) return fade(now.element, 0, 1, WORDS_COME, WAIT);
    if (was && !now && was.element.isConnected) {
      dress(was.element, { zIndex: "9", translate: "0px 0px" });
      return fade(was.element, 1, 0, WORDS_LEAVE);
    }
    const number = now && inside(now.element, "number");
    if (!number || !was || was.text === now.text) return;
    const kept = rolling.get(number) ?? [...number.childNodes];
    if (!rolling.has(number)) number.textContent = was.text;
    rolling.set(number, kept);
    rolls.add(number);
    rollNumber(number, now.text, { motion: "step" });
    clearTimeout(rollsEnd);
    rollsEnd = setTimeout(giveBack, DIGITS_REST);
  };

  const play = (): void => {
    const was = last!;
    if (!row.isConnected) return void (last = undefined);
    const now = look(row);
    const sign = getComputedStyle(row).direction === "rtl" ? -1 : 1;
    let bornEnd = -Infinity;
    for (const [key, tag] of was.tags) if (!now.tags.has(key) && tag.below < 1) leave(tag, now, sign);
    for (const [key, tag] of now.tags) {
      const old = was.tags.get(key);
      const from = old?.seen ?? birthOf(tag, was);
      if (!old && was.typed) bornEnd = from.end;
      if (isSame(from, tag.seen) && !touched.has(tag.tag)) continue;
      travel(tag, from, sign);
      const words = inside(tag.tag, "words");
      const isFolding = tag.below > 1 && (!old || old.below < 1);
      if (isFolding) fade(words, 1, 0, WORDS_LEAVE);
      else if (tag.below < 1 && old && old.below > 1) fade(words, 0, 1, WORDS_COME, WAIT);
      else if (!old && !was.typed) fade(tag.tag, 0, 1, WORDS_COME);
    }
    changeCount(was.count, now.count);
    const field = row.nextElementSibling as HTMLElement | null;
    // Behind the words that turn into a tag, not on them.
    if (field) push(field, sign * (Math.max(was.next, bornEnd + now.gap) - now.next));
    last = undefined;
    settle();
  };

  /** Tidies up after the newest change; older ones end before it. */
  const settle = (): void => {
    const newest = running.at(-1);
    if (!newest) return finish();
    const all = running;
    void Promise.allSettled(all.map((animation) => animation.finished)).then(() => {
      if (running === all && running.at(-1) === newest) finish();
    });
  };

  return {
    before() {
      if (last || !isBrowser() || !row.isConnected || typeof row.animate !== "function") return;
      if (options.isDisabled || reducesMotion() || document.hidden) return finish();
      last = look(row);
      atOnce(row, play);
    },
    finish,
    destroy() {
      last = undefined;
      finish();
      giveBack();
    },
  };
}
