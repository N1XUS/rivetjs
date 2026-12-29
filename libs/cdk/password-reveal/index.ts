// `@rivetjs/cdk/password-reveal`: a password that is shown and hidden. An edge runs along the field: the dots end where it passes, and the
// letters are uncovered behind it, each in the place it will have.
//
// - The letters are the field's own, never a copy: a copy lands a fraction of a pixel off, and the swap at the end is seen as a jump. Only
//   the dots are copies, a second password field exactly over the first (`twinOf`), so they are the browser's own dots too.
// - A field that draws its own fill or frame would lose it under the mask: an empty copy beneath keeps showing it meanwhile.
// - Focus, caret, selection and the scroll of a long password stay. Asked again halfway, the edge turns around.
// - Typing, leaving the field and sending the form end it at once. Nothing is there or running before and after.
import { clamp } from "../gestures/utils.ts";
import { isBare, px, showText, twinOf } from "../input/twin.ts";
import { changesAtOnce } from "../text-transition/stage.ts";

export interface PasswordRevealOptions {
  /** @default true */
  isAnimated?: boolean;
}

export interface PasswordReveal {
  /** Shows the letters, or the dots again. */
  show(isVisible: boolean): void;
  readonly isVisible: boolean;
  destroy(): void;
}

const DURATION = 280;
/** Width of the edge and how far the second one is behind the first, in letters. */
const EDGE = 2.1;
const GAP = 1.4;
/** One frame that took long does not make it jump. */
const LONGEST_FRAME = 40;

interface Run {
  /** 0 at the start of the text, 1 past its end. */
  share: number;
  way: 1 | -1;
  frame: number;
  dotsScroll: number;
  close(): void;
}

/** Where the text of a field begins and ends, roughly: only the way of the edge needs it. */
function spanOf(input: HTMLInputElement, isDots: boolean): readonly [from: number, to: number] {
  const look = getComputedStyle(input);
  const probe = input.ownerDocument.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;pointer-events:none";
  for (const name of ["font", "letter-spacing", "text-transform"]) probe.style.setProperty(name, look.getPropertyValue(name));
  if (isDots) probe.style.setProperty("-webkit-text-security", "disc");
  probe.textContent = input.value;
  input.after(probe);
  const width = probe.offsetWidth + px(look, "text-indent");
  probe.remove();
  const start = input.clientLeft + px(look, "padding-left");
  const room = input.clientWidth - px(look, "padding-left") - px(look, "padding-right");
  if (width >= room) return [start, start + room];
  const { textAlign, direction } = look;
  if (textAlign === "center") return [start + (room - width) / 2, start + (room + width) / 2];
  const isRight = textAlign === "right" || (textAlign !== "left" && (textAlign === "end") !== (direction === "rtl"));
  return isRight ? [start + room - width, start + room] : [start, start + width];
}

export function attachPasswordReveal(input: HTMLInputElement, options: PasswordRevealOptions = {}): PasswordReveal {
  let isVisible = input.type !== "password";
  let run: Run | undefined;

  const setType = (type: "text" | "password"): void => {
    if (input.type === type) return;
    const isFocused = input.ownerDocument.activeElement === input;
    const { selectionStart, selectionEnd, selectionDirection } = input;
    input.type = type;
    if (isFocused) input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
  };

  const end = (): void => {
    const scroll = run && (isVisible ? input.scrollLeft : run.dotsScroll);
    if (run) {
      cancelAnimationFrame(run.frame);
      run.close();
      run = undefined;
      for (const name of ["mask-image", "-webkit-mask-image"]) input.style.removeProperty(name);
      if (!input.getAttribute("style")) input.removeAttribute("style");
    }
    setType(isVisible ? "text" : "password");
    if (scroll !== undefined) input.scrollLeft = scroll;
  };

  const start = (isShown: boolean): void => {
    const scroll = input.scrollLeft;
    setType("password");
    const dotsScroll = isShown ? scroll : input.scrollLeft;
    if (isShown) input.scrollLeft = scroll;
    const dots = twinOf(input, { scroll: dotsScroll });
    const [dotsFrom, dotsTo] = spanOf(input, true);
    setType("text");
    if (!isShown) input.scrollLeft = scroll;
    let back: (() => void) | undefined;
    let frame: HTMLInputElement | undefined;
    if (!isBare(input)) {
      frame = twinOf(input, { value: "", scroll: 0, isUnder: true });
      showText(dots);
      back = showText(input);
    }
    const [from, to] = spanOf(input, false);
    const look = getComputedStyle(input);
    const isRtl = look.direction === "rtl";
    const edge = px(look, "font-size") * EDGE;
    const gap = px(look, "font-size") * GAP;
    const low = Math.min(dotsFrom, from);
    const high = Math.max(dotsTo, to);
    const way = high - low + edge + gap;
    const base = isRtl ? input.offsetWidth - high : low;
    const cover = (element: HTMLElement, place: number, before: string, after: string): void => {
      const mask = `linear-gradient(to ${isRtl ? "left" : "right"}, ${before} ${place}px, ${after} ${place + edge}px)`;
      element.style.setProperty("mask-image", mask, "important");
      element.style.setProperty("-webkit-mask-image", mask, "important");
    };
    const draw = (share: number): void => {
      const place = base + way * share - edge;
      // What leaves goes at the edge, what comes follows a little behind.
      cover(isShown ? dots : input, place, "transparent", "#000");
      cover(isShown ? input : dots, place - gap, "#000", "transparent");
    };
    const mine: Run = {
      share: 0,
      way: 1,
      frame: 0,
      dotsScroll,
      close() {
        dots.remove();
        frame?.remove();
        back?.();
      },
    };
    run = mine;
    let last = performance.now();
    const step = (now: number): void => {
      if (run !== mine) return;
      mine.share = clamp(mine.share + (mine.way * clamp(now - last, 0, LONGEST_FRAME)) / DURATION, 0, 1);
      last = now;
      if (mine.share === (mine.way > 0 ? 1 : 0)) return end();
      draw(mine.share);
      mine.frame = requestAnimationFrame(step);
    };
    draw(0);
    mine.frame = requestAnimationFrame(step);
  };

  const form = input.form;
  input.addEventListener("input", end);
  input.addEventListener("blur", end);
  form?.addEventListener("submit", end, true);
  return {
    get isVisible() {
      return isVisible;
    },
    show(is) {
      if (is === isVisible) return;
      isVisible = is;
      if (options.isAnimated === false || !input.value || changesAtOnce(input)) end();
      else if (run) run.way = run.way > 0 ? -1 : 1;
      else start(is);
    },
    destroy() {
      end();
      input.removeEventListener("input", end);
      input.removeEventListener("blur", end);
      form?.removeEventListener("submit", end, true);
    },
  };
}
