import type { AfterTiming } from "../gestures/index.tsx";
import { openStage, type Stage } from "../text-transition/stage.ts";

/** Plays frames on an element after a wait in ms, and remembers the animation to be able to end it. */
export type Play = (element: Element, frames: Keyframe[], timing: AfterTiming, wait?: number) => Animation;

export const FAST = "cubic-bezier(0.2, 0, 0, 1)";

/** From one word to the next, in ms. */
const CASCADE = 14;
/** A long message does not take longer than this, in ms, until its last word starts. */
const LONGEST = 420;

/** Writes a message word by word on a stage, above the text that is there already. */
export interface WordMotion {
  /** Starts the words one after the other. */
  write(): void;
  /** Takes the stage away at once, so that the text itself shows. */
  stop(): void;
}

/** Prepares the words of one bubble. Every animation goes through `play`, which can end them all. */
export function createWordMotion(content: HTMLElement, play: Play): WordMotion {
  let stage: Stage | undefined;

  /** Puts one word on the stage and lets it come up after its turn. */
  const raiseWord = (node: HTMLElement, word: string, wait: number): Animation => {
    const span = content.ownerDocument.createElement("span");
    span.style.display = "inline-block";
    span.textContent = word;
    node.append(span);
    const frames = [
      { opacity: 0, filter: "blur(5px)", transform: "translateY(6px)" },
      { opacity: 1, filter: "blur(0px)", transform: "none" },
    ];
    return play(span, frames, { duration: 320, easing: FAST }, wait);
  };

  const motion: WordMotion = {
    write() {
      const pieces = content.textContent!.trim().split(/(\s+)/);
      const mine = (stage = openStage(content));
      const step = Math.min(CASCADE, (2 * LONGEST) / pieces.length);
      let last: Animation | undefined;
      pieces.forEach((piece, i) => {
        // Spaces stay text, so lines break where they do in the message.
        if (/^\s/.test(piece)) mine.node.append(piece);
        else last = raiseWord(mine.node, piece, (i / 2) * step);
      });
      if (!last) return;
      last.onfinish = () => {
        if (stage !== mine) return;
        stage = undefined;
        mine.close();
      };
    },
    stop() {
      stage?.close();
      stage = undefined;
    },
  };
  return motion;
}
