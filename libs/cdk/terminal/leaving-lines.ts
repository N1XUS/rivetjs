import { isInView, reducesMotion } from "../gestures/utils.ts";

/** No window shows more lines than these when it is left. */
const MOST = 12;
const LEAVE = { duration: 140, easing: "ease-out", fill: "forwards" } as const;

/** Copies the newest of these lines, whatever happens to them afterwards. */
export const copyLastLines = (lines: readonly Node[]): Node[] =>
  lines.slice(-MOST).map((line) => line.cloneNode(true));

/**
 * Lets the lines of the run before leave at the top while the first new ones come. They are gone from the page by
 * then, so a copy leaves. `words` stands in for lines that were emptied before they went.
 */
export function letLinesLeave(
  view: HTMLElement,
  lines: HTMLElement,
  gone: readonly Node[],
  words: readonly Node[] = gone,
): void {
  if (!gone.length || reducesMotion() || !isInView(view)) return;
  const copy = lines.cloneNode(false) as HTMLElement;
  copy.append(...copyLastLines(words));
  copy.inert = true;
  copy.removeAttribute("data-terminal-lines");
  Object.assign(copy.style, {
    position: "absolute",
    insetInline: "0",
    bottom: "0",
    transform: "none",
    pointerEvents: "none",
  });
  view.append(copy);
  const frames = [
    { opacity: 1, transform: "none" },
    { opacity: 0, transform: "translateY(-10px)" },
  ];
  copy.animate(frames, LEAVE).onfinish = () => copy.remove();
}
