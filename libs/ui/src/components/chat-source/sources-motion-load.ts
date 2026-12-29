// The light side of `sources-motion.ts`. A page that shows such a line has the module with the component's code (page idle, or first
// input), so the very first press already moves; a page with single pills never asks for it.
let attach: typeof import("./sources-motion.ts").attachSourcesMotion | undefined;

/** Fetches the motion and keeps it for the next list. */
const load = async (): Promise<void> => {
  attach = (await import("./sources-motion.ts")).attachSourcesMotion;
};

if (typeof document !== "undefined" && document.querySelector("[data-chat-sources]")) await load();

/** Moves the icons of a list from now on, or as soon as the motion is there. Gives back what ends it. */
export function moveSources(root: HTMLElement, isEnabled: () => boolean): () => void {
  if (attach) return attach(root, isEnabled);
  let stop: (() => void) | undefined;
  let isOver = false;
  void load().then(() => {
    if (!isOver) stop = attach!(root, isEnabled);
  });
  return () => {
    isOver = true;
    stop?.();
  };
}
