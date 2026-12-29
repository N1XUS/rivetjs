// Loaded together with the code of Tabs, when the page has some that move (`data-tabs-motion`): the first press already moves.
// Tabs that are made in the browser ask for the motion when they are made.
import type { AttachTabsMotion, TabsMotion, TabsMotionOptions } from "@rivetjs/cdk/tabs/motion";

let attach: typeof import("@rivetjs/cdk/tabs/motion").attachTabsMotion | undefined;

/** Fetches the motion, which is a file of its own. */
const load = (): Promise<unknown> =>
  import("@rivetjs/cdk/tabs/motion").then((module) => (attach = module.attachTabsMotion));

if (typeof document !== "undefined" && document.querySelector("[data-tabs-motion]")) await load();

/** The `motion` of the cdk Tabs: the mark that glides, the panels, and the finger that pulls them. */
export function moveTabs(options: TabsMotionOptions): AttachTabsMotion {
  return (tabs) => (attach ? attach(tabs, options) : attachLater(tabs, options));
}

/** Stands in for the motion until it is fetched, and then tells it which root and panels there are. */
function attachLater(tabs: Parameters<AttachTabsMotion>[0], options: TabsMotionOptions): TabsMotion {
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
  const standIn: TabsMotion = {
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
  return standIn;
}
