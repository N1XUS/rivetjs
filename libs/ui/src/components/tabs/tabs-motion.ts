// The gliding mark and the moving panels of Tabs: the on-demand side of `@rivetjs/cdk/tabs/motion`. Tabs say in their markup that they move
// (`data-tabs-motion`). The module is loaded with the component's code (a built page runs that when it is idle) when the page has such tabs, so the very first
// press already moves; tabs made in the browser ask for it when they are created.
import type { AttachTabsMotion, TabsMotion, TabsMotionOptions } from "@rivetjs/cdk/tabs/motion";

let attach: typeof import("@rivetjs/cdk/tabs/motion").attachTabsMotion | undefined;
const load = (): Promise<unknown> => import("@rivetjs/cdk/tabs/motion").then((module) => (attach = module.attachTabsMotion));

if (typeof document !== "undefined" && document.querySelector("[data-tabs-motion]")) await load();

/** `motion` of the cdk Tabs. */
export function moveTabs(options: TabsMotionOptions): AttachTabsMotion {
  return (tabs) => {
    if (attach) return attach(tabs, options);
    let motion: TabsMotion | undefined;
    let isGone = false;
    let root: HTMLElement | undefined;
    const panels: Parameters<TabsMotion["panel"]>[] = [];
    void load().then(() => {
      if (isGone) return;
      motion = attach!(tabs, options);
      for (const panel of panels) motion.panel(...panel);
      if (root) motion.attach(root);
    });
    return {
      attach(element) {
        root = element;
        motion?.attach(element);
      },
      change: (key) => motion?.change(key),
      panel(...panel) {
        panels.push(panel);
        motion?.panel(...panel);
      },
      press: (event) => motion?.press(event),
      destroy() {
        isGone = true;
        motion?.destroy();
      },
    };
  };
}
