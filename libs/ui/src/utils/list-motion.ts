// Rows of a table, a grid or a list that move to their new places: the on-demand side of `@rivetjs/cdk/list-motion`. A list whose
// rows come from data says so in its markup (`data-list-motion`). The module that moves it is loaded with the component's code (page idle,
// or first input) when the page has such a list, so the very first press already moves, and when such a list is created in the browser. A page
// without one never asks for it.
import type { ListMotionController, RowsChange } from "@rivetjs/cdk/list-motion";

let attach: typeof import("@rivetjs/cdk/list-motion").attachListMotion | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/list-motion").then((module) => (attach = module.attachListMotion));

if (typeof document !== "undefined" && document.querySelector("[data-list-motion]")) await load();

/**
 * `beforeRowsChange` of the cdk part. `card` finds the box whose edges follow the rows; without it that is the next one around them that has
 * a colour, a border or a shadow.
 */
export function moveRows(card: string | undefined, isAnimated: () => boolean | undefined): (change: RowsChange) => void {
  if (!attach && typeof document !== "undefined") void load();
  let motion: ListMotionController | undefined;
  let rows: HTMLElement | undefined;
  return (change) => {
    if (!attach) return;
    if (rows !== change.rows) {
      motion?.destroy();
      rows = change.rows;
      motion = attach({
        frame: card === undefined ? undefined : rows.closest<HTMLElement>(card),
        get isDisabled() {
          return isAnimated() === false;
        },
      });
    }
    motion!.before(change);
  };
}
