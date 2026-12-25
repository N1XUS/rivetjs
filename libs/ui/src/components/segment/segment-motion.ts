// The gliding mark of a Segment: the on-demand side of `@rivetjs/cdk/selection-mark`. A segment says in its markup that it moves
// (`data-segment-motion`). The module is loaded with the component's code (a built page runs that when it is idle) when the page has such a segment, so the very
// first press already moves; a segment made in the browser asks for it when it is created.
import type { AttachGroupMotion, GroupMotion, GroupMotionOptions } from "@rivetjs/cdk/selection-mark";

let attach: typeof import("@rivetjs/cdk/selection-mark").attachGroupMotion | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/selection-mark").then(({ attachGroupMotion }) => (attach = attachGroupMotion));

if (typeof document !== "undefined" && document.querySelector("[data-segment-motion]")) await load();

/** `motion` of the cdk ToggleButtonGroup. */
export function moveSegment(options: GroupMotionOptions): AttachGroupMotion {
  return (group) => {
    if (attach) return attach(group, options);
    let motion: GroupMotion | undefined;
    let isGone = false;
    let list: HTMLElement | undefined;
    void load().then(() => {
      if (isGone) return;
      motion = attach!(group, options);
      if (list) motion.attach(list);
    });
    return {
      attach(element) {
        list = element;
        motion?.attach(element);
      },
      change: () => motion?.change(),
      destroy() {
        isGone = true;
        motion?.destroy();
      },
    };
  };
}
