// The moving marks of a ToggleButtonGroup: the on-demand side of `@rivetjs/cdk/selection-mark`, as in `../segment/segment-motion.ts`. A group
// says in its markup that it moves (`data-toggle-motion`). The module is loaded with the component's code when the page has such a group, so
// the very first press already moves; a group made in the browser asks for it when it is created.
import type { AttachGroupMotion, GroupMotion, ToggleMotionOptions } from "@rivetjs/cdk/selection-mark";

let attach: typeof import("@rivetjs/cdk/selection-mark").attachToggleMotion | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/selection-mark").then(({ attachToggleMotion }) => (attach = attachToggleMotion));

if (typeof document !== "undefined" && document.querySelector("[data-toggle-motion]")) await load();

/** `motion` of the cdk ToggleButtonGroup. */
export function moveToggles(options: ToggleMotionOptions): AttachGroupMotion {
  return (group) => {
    if (attach) return attach(group, options);
    let motion: GroupMotion | undefined;
    let isGone = false;
    void load().then(() => {
      if (!isGone) motion = attach!(group, options);
    });
    return {
      attach() {},
      change: () => motion?.change(),
      destroy() {
        isGone = true;
        motion?.destroy();
      },
    };
  };
}
