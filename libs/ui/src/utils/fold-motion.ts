// Tags in one line that move to their new places: the on-demand side of `@rivetjs/cdk/list-motion/fold`, loaded like `list-motion.ts`
// (mark in the markup: `data-fold`).
import type { FoldMotionController } from "@rivetjs/cdk/list-motion/fold";

let attach: typeof import("@rivetjs/cdk/list-motion/fold").attachFoldMotion | undefined;

/** Asks for the module that moves the tags. */
const load = (): Promise<unknown> => import("@rivetjs/cdk/list-motion/fold").then((module) => (attach = module.attachFoldMotion));

if (typeof document !== "undefined" && document.querySelector("[data-fold]")) await load();

/** Gives a function to call right before the tags of `row` change, so that they move to their new places. */
export function moveFolded(row: () => HTMLElement | null | undefined, isAnimated: () => boolean | undefined): () => void {
  if (!attach && typeof document !== "undefined") void load();
  let element: HTMLElement | undefined;
  let motion: FoldMotionController | undefined;
  return () => {
    const next = row();
    if (!attach || !next) return;
    if (element !== next) {
      motion?.destroy();
      element = next;
      motion = attach(next, {
        get isDisabled() {
          return isAnimated() === false;
        },
      });
    }
    motion!.before();
  };
}
