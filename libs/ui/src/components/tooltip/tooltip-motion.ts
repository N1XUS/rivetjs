import type { PanelMotion, PanelMotionController } from "@rivetjs/cdk/panel-motion";

/** So long, in ms, an open tooltip stays unseen while the code for its motion loads. */
const PATIENCE = 100;
/** How long the fade takes, in ms, when the code did not come in time. */
const FADE = 100;

let attach: PanelMotion | undefined;
let loading: Promise<unknown> | undefined;

/** Loads the code for the motion, once. Called at the first hover or focus of a page, never on the server. */
export const loadTooltipMotion = (): Promise<unknown> | undefined =>
  typeof document === "undefined"
    ? undefined
    : (loading ??= import("@rivetjs/cdk/panel-motion/tooltip").then(
        ({ attachTooltipMotion }) => (attach = attachTooltipMotion),
        // The next tooltip asks again.
        () => (loading = undefined),
      ));

/** The `motion` of the cdk tooltip: comes from its button and slides to the next. Without the code it fades. */
export const moveTooltip: PanelMotion = (panel, source) => {
  if (attach) return attach(panel, source);
  /** The real motion, once its code is there. */
  let motion: PanelMotionController | undefined;
  /** The fade in its place, for as long as this tooltip lives. */
  let fading: Animation | undefined;
  /** Counts every opening and closing, so that what waits knows when it is out of date. */
  let turn = 0;

  const ownOpacity = panel.style.opacity;
  /** Fades from what shows now, so that turning back halfway makes no jump. */
  const fadeTo = async (opacity: number): Promise<void> => {
    const from = Number(getComputedStyle(panel).opacity);
    fading?.cancel();
    const mine = (fading = panel.animate([{ opacity: from }, { opacity }], {
      duration: FADE,
      fill: "forwards",
    }));
    await mine.finished.catch(() => {});
    // At rest nothing is left.
    if (opacity && fading === mine) mine.cancel();
  };
  const controller: PanelMotionController = {
    async open() {
      const mine = ++turn;
      if (motion) return motion.open();
      if (fading) return fadeTo(1);
      panel.style.opacity = "0";
      await Promise.race([loadTooltipMotion(), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
      // Closed meanwhile, it stays unseen; opened again, that one goes on.
      if (mine !== turn) return;
      panel.style.opacity = ownOpacity;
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
  return controller;
};
