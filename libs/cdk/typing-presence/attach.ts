import { glide, reducesMotion } from "../gestures/index.tsx";
import { changesAtOnce } from "../text-transition/stage.ts";
import { createBubbleMotion } from "./motion.ts";
import { neighboursOf, placeOf } from "./row.ts";
import type { TypingPresenceController, TypingPresenceOptions } from "./types.ts";

/** So long, in ms, an empty bubble waits for its message: the text can come a moment after the end of the typing. */
const GRACE = 50;

const controllers = new WeakMap<HTMLElement, TypingPresenceController>();

/** Makes a bubble out of parts that it finds by attribute. Their markup and styles are described in `CLAUDE.md`. */
export function attachTypingPresence(
  root: HTMLElement,
  options: TypingPresenceOptions = {},
): TypingPresenceController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const content = root.querySelector<HTMLElement>("[data-typing-content]")!;
  const motion = createBubbleMotion(root, content);
  /** Where the row is: in the list, on its way out, or out of sight until it types again. */
  let place: "here" | "leaving" | "left" = "here";
  let waiting: ReturnType<typeof setTimeout> | undefined;

  /** What takes the place in the list now. */
  const rowOf = (): HTMLElement => placeOf(options.row?.() ?? root);
  /** Whether the message is in the bubble already. */
  const hasMessage = (): boolean => content.childElementCount > 0 || content.textContent!.trim() !== "";

  /** The row comes in, and the rows around make room from where they were. */
  const enter = (): void => {
    const row = rowOf();
    // The row is in its place already. Without it for a moment, to know where the others come from.
    row.style.display = "none";
    glide(neighboursOf(row), () => (row.style.display = ""));
    if (canMove(root)) motion.enter(options.avatar?.() ?? null);
  };

  /** The dots become the message. */
  const say = (): void => {
    const row = rowOf();
    const avatar = options.avatar?.();
    const dots = motion.measureDots();
    motion.settle();
    const others = neighboursOf(row);
    if (avatar && row !== root) others.push(avatar);
    glide(others, () => root.removeAttribute("data-typing"));
    options.onChange?.(false);
    if (!changesAtOnce(root)) motion.say(dots);
  };

  /** The row goes, then the gap closes, then the app is told. */
  const leave = (): void => {
    const row = rowOf();
    place = "leaving";
    /** The row cannot be seen any more, unless somebody types again in the meantime. */
    const finish = (): void => {
      if (place !== "leaving") return;
      place = "left";
      glide(neighboursOf(rowOf()), () => (row.style.display = "none"));
      motion.settle();
      options.onLeft?.();
    };
    if (canMove(row)) motion.leave(row, finish);
    else finish();
  };

  /** The person types, maybe again while the row is on its way out. */
  const showDots = (isNew: boolean): void => {
    if (place === "leaving" || !root.hasAttribute("data-typing")) motion.settle();
    const isBack = place === "left";
    place = "here";
    root.setAttribute("data-typing", "");
    options.onChange?.(true);
    if (isNew || isBack) enter();
  };

  /** The person has stopped. An empty bubble gets a moment for its text to come. */
  const endDots = (): void => {
    if (!root.hasAttribute("data-typing") || place !== "here") return;
    if (hasMessage()) say();
    else waiting = setTimeout(() => (hasMessage() ? say() : leave()), GRACE);
  };

  const controller: TypingPresenceController = {
    show(isTyping, isNew = false) {
      clearTimeout(waiting);
      if (isTyping) showDots(isNew);
      else endDots();
    },
    destroy() {
      clearTimeout(waiting);
      if (place === "leaving") place = "here";
      motion.settle();
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}

/** Whether an element may move: not with reduced motion, and not where the browser cannot animate. */
const canMove = (element: HTMLElement): boolean => !reducesMotion() && typeof element.animate === "function";
