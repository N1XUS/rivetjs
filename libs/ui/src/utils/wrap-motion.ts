// Tags that move to their new places: the on-demand side of `@rivetjs/cdk/list-motion/wrap`, loaded like `list-motion.ts` (mark in the
// markup: `data-wrap-motion`).
import type { RowsChange, WrapMotionController } from "@rivetjs/cdk/list-motion/wrap";

let attach: typeof import("@rivetjs/cdk/list-motion/wrap").attachWrapMotion | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/list-motion/wrap").then((module) => (attach = module.attachWrapMotion));

if (typeof document !== "undefined" && document.querySelector("[data-wrap-motion]")) await load();

/** `beforeRowsChange` of the cdk part. `frame` finds what belongs to the list: what stands below the list in it follows its height. */
export function moveTags(frame: string, isAnimated: () => boolean | undefined): (change: RowsChange) => void {
  if (!attach && typeof document !== "undefined") void load();
  let motion: WrapMotionController | undefined;
  let rows: HTMLElement | undefined;
  return (change) => {
    if (!attach) return;
    if (rows !== change.rows) {
      motion?.destroy();
      rows = change.rows;
      motion = attach({
        frame: rows.closest<HTMLElement>(frame),
        get isDisabled() {
          return isAnimated() === false;
        },
      });
    }
    motion!.before(change);
  };
}
