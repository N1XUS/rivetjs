import { attachHomeHouse } from "@rivetjs/cdk/home-plan/house";
import type { HomeHouseController, HomeHouseOptions } from "@rivetjs/cdk/home-plan/house";
import { createRoot, effect, signal } from "@rivetjs/reactivity";

/**
 * Attaches the canvas of a home with floors, layers or zoom, and draws again when a signal changes that a layer has read. Only loaded
 * when such a home comes into view.
 */
export function attachHouse(element: HTMLElement, options: HomeHouseOptions): HomeHouseController {
  let home: HomeHouseController | undefined;
  let picture: (() => void) | undefined;
  let count = 0;
  const next = signal(0);

  // Every picture is one run of this effect, so it knows what the picture was made of. A run without a picture: something of that changed.
  const { dispose } = createRoot(() =>
    effect(() => {
      next();
      const run = picture;
      picture = undefined;
      if (run) run();
      else home?.wake();
    }),
  );

  /** Draws one picture inside the effect above. */
  function track(run: () => void): void {
    picture = run;
    next.set(++count);
    // Inside a batch effects wait; the picture does not.
    if (!picture) return;
    picture = undefined;
    run();
  }

  // The options are getters, asked again for every picture: a spread would read them once.
  const tracked = Object.defineProperties({} as HomeHouseOptions, {
    ...Object.getOwnPropertyDescriptors(options),
    track: { value: track },
  });
  home = attachHomeHouse(element, tracked);

  const { destroy } = home;
  const controller: HomeHouseController = {
    ...home,
    destroy() {
      dispose();
      destroy();
    },
  };
  return controller;
}
