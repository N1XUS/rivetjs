import { reactionCounts } from "@rivetjs/cdk/swipe-reply";
import { effect, onCleanup } from "@rivetjs/reactivity";

/**
 * Moves what changes in the row of `SwipeReply.Counts`; the result is the ref of the row. Call it in the browser only, before the
 * row is rendered: its effect runs before theirs, so the row is remembered while the page still shows the old one.
 */
export function moveCounts(readContent: () => string): (row: Element) => void {
  let row: Element | undefined;
  let last: string | undefined;
  const motion = reactionCounts(() => row as HTMLElement | undefined);
  effect(() => {
    const content = readContent();
    if (last !== undefined && last !== content) {
      motion.note();
      queueMicrotask(motion.go);
    }
    last = content;
  });
  onCleanup(motion.end);
  return (element) => {
    row = element;
  };
}
