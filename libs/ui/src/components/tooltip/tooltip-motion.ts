// How a tooltip moves: the on-demand side of `@rivetjs/cdk/panel-motion/tooltip`. A page with tooltips loads nothing of it before the first input.
// The code of a tooltip runs at the first hover or focus (on a built page) and asks for the module then. A tooltip that opens before it is there
// stays unseen for up to 100 ms and then moves like every other one; on a slower network it fades.
import type { PanelMotion, PanelMotionController } from "@rivetjs/cdk/panel-motion";

const PATIENCE = 100;
const FADE = 100;

let attach: PanelMotion | undefined;
let loading: Promise<unknown> | undefined;

export const loadTooltipMotion = (): Promise<unknown> | undefined =>
  typeof document === "undefined"
    ? undefined
    : (loading ??= import("@rivetjs/cdk/panel-motion/tooltip").then(
        ({ attachTooltipMotion }) => (attach = attachTooltipMotion),
        // The next tooltip asks again.
        () => (loading = undefined),
      ));

/** `motion` of the cdk Tooltip. */
export const moveTooltip: PanelMotion = (panel, source) => {
  if (attach) return attach(panel, source);
  let motion: PanelMotionController | undefined;
  let fading: Animation | undefined;
  /** Opened, closed or gone since: what waits is over. */
  let turn = 0;

  const hide = panel.style.opacity;
  const fadeTo = async (opacity: number): Promise<void> => {
    const from = Number(getComputedStyle(panel).opacity);
    fading?.cancel();
    const mine = (fading = panel.animate([{ opacity: from }, { opacity }], { duration: FADE, fill: "forwards" }));
    await mine.finished.catch(() => {});
    // At rest nothing is left.
    if (opacity && fading === mine) mine.cancel();
  };
  return {
    async open() {
      const mine = ++turn;
      if (motion) return motion.open();
      if (fading) return fadeTo(1);
      panel.style.opacity = "0";
      await Promise.race([loadTooltipMotion(), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
      // Closed meanwhile, it stays unseen; opened again, that one goes on.
      if (mine !== turn) return;
      panel.style.opacity = hide;
      if (attach) return (motion = attach(panel, source)).open();
      fading = panel.animate([{ opacity: 0 }, { opacity: 0 }], { fill: "forwards" });
      return fadeTo(1);
    },
    async close() {
      const mine = ++turn;
      if (motion) return motion.close();
      // Not seen yet.
      if (!fading) return;
      await fadeTo(0);
      if (mine !== turn) return new Promise(() => {});
    },
    update: () => motion?.update(),
    destroy() {
      turn++;
      fading?.cancel();
      motion?.destroy();
    },
  };
};
