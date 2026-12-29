import { animateAfter, reducesMotion } from "../gestures/index.tsx";
import { createOptionLines } from "./option-lines.ts";
import type { OptionSize } from "./option-size.ts";
import { pieceOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";
import type { DeliveryTexts } from "./texts.ts";
import type { DeliveryOptionView } from "./view.ts";

/** Options without a counterpart: faded out before the room closes, and faded in when most of the room is there. */
const LEAVE = 110;
const ARRIVE = 220;
/** From one option to the next. */
const NEXT = 30;
/** The old words are away before the new letters come. */
const WORDS_AWAY = 100;

/** What the options have to show, and when. */
interface Showing {
  /** One entry for each place, `null` where the chosen way has no option. */
  options: readonly (DeliveryOptionView | null)[];
  /** How many ms the words of the first option wait. */
  wait: number;
  /** Called while the options are measured, so that an app can draw a part of their new height. */
  tell: () => void;
}

/** Shows as many options as the chosen way has: some come, some go, and the words of the others change. */
export function createOptionRows(parts: DeliveryParts, texts: DeliveryTexts, size: OptionSize) {
  const lines = createOptionLines(parts);
  const leaving = new Map<HTMLElement, Animation>();
  let closing: ReturnType<typeof setTimeout> | undefined;

  /** Tells whether an option is on the page to stay. */
  const isThere = (label: HTMLElement): boolean => !label.hasAttribute("data-none") && !leaving.has(label);

  /** Tells whether an option has to be drawn anew. Without words of ours in it only the app knows, so the answer is yes. */
  const hasNews = (label: HTMLElement, option: DeliveryOptionView | null | undefined): boolean => {
    if (!option) return false;
    const name = pieceOf(label, "name");
    return (
      !name || !texts.isShown(name, option.label) || !texts.isShown(pieceOf(label, "detail"), option.detail)
    );
  };

  /** Writes the words of one option and gives it its place. */
  const write = (label: HTMLElement, option: DeliveryOptionView, wait: number): void => {
    const isHidden = label.hasAttribute("data-none");
    const words = [
      [pieceOf(label, "name"), option.label],
      [pieceOf(label, "detail"), option.detail],
    ] as const;
    for (const [element, text] of words) {
      if (!element || texts.isShown(element, text)) continue;
      if (isHidden) texts.put(element, text);
      else texts.swap(element, text, WORDS_AWAY + wait);
    }
    label.removeAttribute("data-none");
  };

  /** Lets an option come in, or come back from what is seen of it when it was on its way out. */
  const enter = (label: HTMLElement, index: number): void => {
    const way = leaving.get(label);
    const from = way
      ? { opacity: getComputedStyle(label).opacity }
      : { opacity: 0, transform: "translate3d(0, -8px, 0)" };
    way?.cancel();
    leaving.delete(label);
    animateAfter(label, way ? 0 : LEAVE + index * NEXT, [from, { opacity: 1, transform: "none" }], {
      duration: ARRIVE,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    });
  };

  /** Fades an option out. It keeps its place until `closeGap`. */
  const leave = (label: HTMLElement): void => {
    const timing = { duration: LEAVE, easing: "ease-in", fill: "forwards" } as const;
    leaving.set(label, label.animate([{}, { opacity: 0 }], timing));
  };

  /** Takes the places of the faded options away and lets the others close up. */
  const closeGap = (): void => {
    size.refit(() => hide(leaving.keys()));
    for (const animation of leaving.values()) animation.cancel();
    leaving.clear();
  };

  return {
    /** Shows the options of a view. The words of all of them change in one layout, the new ones come one after the other. */
    show({ options, wait, tell }: Showing): void {
      const labels = parts.all("option");
      const arriving = labels.filter((label, i) => options[i] && !isThere(label));
      const going = labels.filter((label, i) => !options[i] && isThere(label));
      const isNews = labels.some((label, i) => hasNews(label, options[i]));
      if (!arriving.length && !going.length && !isNews) return tell();

      /** Tells the app first, then writes the options it did not draw itself. */
      const writeAll = (): void => {
        tell();
        labels.forEach((label, i) => {
          if (options[i]) write(label, options[i], wait + i * NEXT);
        });
      };
      lines.moveAlong(() => size.refit(writeAll));

      if (reducesMotion()) return hide(going);
      arriving.forEach(enter);
      going.forEach(leave);
      clearTimeout(closing);
      if (leaving.size) closing = setTimeout(closeGap, LEAVE);
    },

    /** Stops the options that are on their way out. */
    destroy(): void {
      clearTimeout(closing);
      for (const animation of leaving.values()) animation.cancel();
    },
  };
}

/** Takes the places of options that nobody uses. */
const hide = (labels: Iterable<HTMLElement>): void => {
  for (const label of labels) label.setAttribute("data-none", "");
};
