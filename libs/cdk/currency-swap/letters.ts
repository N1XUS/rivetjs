import { animateAfter, clamp } from "../gestures/index.tsx";
import { changesAtOnce, openStage, readText, writeText } from "../text-transition/stage.ts";
import type { Stage } from "../text-transition/stage.ts";
import { playSpring } from "./play-spring.ts";

/** Until the first letter changes, and from one to the next. */
const FIRST_LETTER = 60;
const NEXT_LETTER = 45;
const MOVE = { stiffness: 420, damping: 34 };
const ENTER = { stiffness: 420, damping: 28 };
const LEAVE = 160;

/** A change of letters that is on its way. */
interface Spelling {
  /** The layer above the text in which the letters move. */
  stage: Stage;
  /** Ends the change when the last letter has arrived. */
  timer: ReturnType<typeof setTimeout>;
}

/** One letter and where it stands. */
interface Letter {
  /** The letter itself, a single character. */
  text: string;
  /** Its left edge inside the element, in pixels. */
  left: number;
}

const spellings = new WeakMap<HTMLElement, Spelling>();

/** Changes the letters one after the other. Those that stay move over to their new places. */
export function changeLetters(element: HTMLElement, next: string): void {
  const last = readText(element);
  stopLetters(element);
  if (last === next) return;
  if (changesAtOnce(element)) return writeText(element, next);

  const before = lettersOf(element);
  writeText(element, next);
  const after = lettersOf(element);
  const stage = openStage(element);
  const animations: (Animation | undefined)[] = [];
  let wait = FIRST_LETTER;
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const [was, is] = [before[i], after[i]];
    if (was && is && was.text === is.text) {
      animations.push(moveOver(putLetter(stage, is), was.left - is.left));
      continue;
    }
    if (was) animations.push(leave(putLetter(stage, was), wait));
    if (is) animations.push(enter(putLetter(stage, is), wait));
    wait += NEXT_LETTER;
  }
  const duration = Math.max(0, ...animations.map(endOf));
  spellings.set(element, { stage, timer: setTimeout(() => stopLetters(element), duration) });
}

/** Ends a change at once: the new letters stand there. */
export function stopLetters(element: HTMLElement): void {
  const spelling = spellings.get(element);
  if (!spelling) return;
  spellings.delete(element);
  clearTimeout(spelling.timer);
  spelling.stage.close();
}

/** Reads where every letter stands, with the transforms of the page taken out. */
function lettersOf(element: HTMLElement): Letter[] {
  const node = element.firstChild as Text;
  const box = element.getBoundingClientRect();
  const seenScale = box.width / (element.offsetWidth || 1) || 1;
  const range = element.ownerDocument.createRange();
  return [...node.data].map((text, i) => {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    return { text, left: (range.getBoundingClientRect().left - box.left) / seenScale };
  });
}

/** Puts a copy of a letter into the layer, exactly over its place. */
function putLetter(stage: Stage, { text, left }: Letter): HTMLElement {
  const letter = stage.node.ownerDocument.createElement("span");
  letter.textContent = text;
  letter.style.cssText = `position:absolute;top:0;left:${left}px`;
  stage.node.append(letter);
  return letter;
}

/** Lets a letter that stays slide to its new place. */
const moveOver = (letter: HTMLElement, distance: number): Animation | undefined =>
  playSpring(letter, MOVE, FIRST_LETTER, (at) => ({ transform: `translateX(${distance * (1 - at)}px)` }));

/** Lets an old letter go up and fade. */
const leave = (letter: HTMLElement, wait: number): Animation => {
  const frames = [
    { transform: "none", opacity: 1, easing: "ease-out" },
    { transform: "translateY(-60%)", opacity: 0 },
  ];
  return animateAfter(letter, wait, frames, { duration: LEAVE, fill: "forwards" });
};

/** Lets a new letter come up from below. */
const enter = (letter: HTMLElement, wait: number): Animation | undefined =>
  playSpring(letter, ENTER, wait, (at) => ({
    transform: `translateY(${70 * (1 - at)}%)`,
    opacity: clamp(at * 1.5, 0, 1),
  }));

/** How long an animation plays with its wait, in milliseconds. */
const endOf = (animation: Animation | undefined): number =>
  Number(animation?.effect!.getComputedTiming().endTime ?? 0);
