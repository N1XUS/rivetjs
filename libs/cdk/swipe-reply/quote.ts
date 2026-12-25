// The box above the composer that shows what is being answered. The arrow of the message flies into it.
import { directionOf, reducesMotion } from "../gestures/index.tsx";

const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";
/** Runs on every box that is on its way. */
const moving = new WeakMap<HTMLElement, Animation[]>();
/** An arrow from longer ago has nothing to do with the box that opens now. */
const FRESH = 600;

let last: { rect: DOMRect; time: number } | undefined;

/** Remembers where the arrow of a message is at this moment. */
export const leaveFrom = (arrow: HTMLElement | null): void => {
  const rect = arrow?.getBoundingClientRect();
  last = rect && Number(getComputedStyle(arrow!).opacity) > 0 ? { rect, time: performance.now() } : undefined;
};

/**
 * Opens or closes the box `[data-reply-quote]`. Call it after the box has its final size (`0` high when closed). Its first child is
 * laid out against the bottom edge; `[data-reply-quote-icon]` and `[data-reply-quote-text]` in it arrive one after the other.
 *
 * @param before height of the box before the change, in px. A box that is still on its way starts from where it is.
 * @returns its final height, for the next call: right after this one the box has the height of its first frame.
 */
export function moveQuote(box: HTMLElement, isOpen: boolean, before: number): number {
  const running = (moving.get(box) ?? []).filter((animation) => animation.playState === "running");
  const shade = running.length ? Number(getComputedStyle(box).opacity) : isOpen ? 0 : 1;
  if (running.length) before = box.offsetHeight;
  for (const animation of running) animation.cancel();
  const height = box.offsetHeight;
  if (reducesMotion()) return height;
  const icon = box.querySelector<HTMLElement>("[data-reply-quote-icon]");
  const text = box.querySelector<HTMLElement>("[data-reply-quote-text]");
  const start = last && performance.now() - last.time < FRESH ? last.rect : undefined;
  last = undefined;
  if (height !== before)
    moving.set(box, [
      box.animate([{ height: `${before}px` }, { height: `${height}px` }], { duration: isOpen ? 320 : 240, easing: FLUID }),
      box.animate(
        [
          { opacity: shade, visibility: "visible" },
          { opacity: isOpen ? 1 : 0, visibility: "visible" },
        ],
        { duration: isOpen ? 180 : 160, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      ),
    ]);
  if (!isOpen) return height;
  if (icon && start) {
    // Read with the box still closed by the animation above: what is below the box does not move, so neither does its bottom edge.
    const to = icon.getBoundingClientRect();
    icon.animate(
      [
        { transform: `translate(${start.x + start.width / 2 - to.x - to.width / 2}px, ${start.y + start.height / 2 - to.y - to.height / 2}px)` },
        { transform: "none" },
      ],
      { duration: 420, easing: FLUID },
    );
  }
  text?.animate(
    [
      { opacity: 0, transform: `translateX(${-12 * directionOf(box)}px)` },
      { opacity: 1, transform: "none" },
    ],
    { duration: 320, delay: before ? 0 : 90, easing: FLUID, fill: "backwards" },
  );
  return height;
}
