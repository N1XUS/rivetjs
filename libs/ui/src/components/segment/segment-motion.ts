import type { AttachGroupMotion, GroupMotion, GroupMotionOptions } from "@rivetjs/cdk/selection-mark";

/** The code that moves the mark, once it is there. */
let attach: typeof import("@rivetjs/cdk/selection-mark").attachGroupMotion | undefined;
/** Gets the code that moves the mark. It is a file of its own, loaded only when a segment asks. */
const load = (): Promise<unknown> =>
  import("@rivetjs/cdk/selection-mark").then(({ attachGroupMotion }) => (attach = attachGroupMotion));

if (typeof document !== "undefined" && document.querySelector("[data-segment-motion]")) await load();

/**
 * The gliding mark of one segment, for `motion` of the cdk ToggleButtonGroup. Its code may still be on the
 * way.
 */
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
      /** Keeps the row of items until the code is there, then hands it over. */
      attach(element) {
        list = element;
        motion?.attach(element);
      },
      /** Moves the mark to the item that is selected now. */
      change: () => motion?.change(),
      /** Stops the mark, also when its code comes later. */
      destroy() {
        isGone = true;
        motion?.destroy();
      },
    };
  };
}
