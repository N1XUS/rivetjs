import type { AttachGroupMotion, GroupMotion, ToggleMotionOptions } from "@rivetjs/cdk/selection-mark";

/** What moves the marks, once its code is here. */
let attach: typeof import("@rivetjs/cdk/selection-mark").attachToggleMotion | undefined;
/** Gets the code that moves the marks, only for a page that has such a group. */
const load = (): Promise<unknown> =>
  import("@rivetjs/cdk/selection-mark").then(({ attachToggleMotion }) => (attach = attachToggleMotion));

if (typeof document !== "undefined" && document.querySelector("[data-toggle-motion]")) await load();

/**
 * Lets the marks of a group move, for `motion` of the cdk group. Until the code is loaded the buttons change
 * where they are.
 */
export function moveToggles(options: ToggleMotionOptions): AttachGroupMotion {
  return (group) => {
    if (attach) return attach(group, options);
    let motion: GroupMotion | undefined;
    let isGone = false;
    void load().then(() => {
      if (!isGone) motion = attach!(group, options);
    });
    return {
      /** Nothing to do yet: the code that moves the marks takes the group once it is here. */
      attach() {},
      /** Tells the marks that another button was pressed. Before the code is here nothing moves. */
      change: () => motion?.change(),
      /** Takes the marks away with the group, also when their code comes only afterwards. */
      destroy() {
        isGone = true;
        motion?.destroy();
      },
    };
  };
}
