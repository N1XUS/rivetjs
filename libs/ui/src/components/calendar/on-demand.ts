/** What somebody at a calendar does first. A screen reader may send nothing but `click`. */
const INPUTS = ["pointerover", "pointerdown", "keydown", "click"] as const;

let input: Promise<void> | undefined;

/** Waits for the first input in any calendar that moves. One promise and one set of listeners for the whole page. */
const firstInput = (): Promise<void> =>
  (input ??= new Promise((resolve) => {
    /** Looks whether the input was in a calendar, and stops listening then. */
    const listen = ({ target }: Event): void => {
      if (!(target instanceof Element && target.closest("[data-calendar-motion]"))) return;
      for (const type of INPUTS) document.removeEventListener(type, listen, true);
      resolve();
    };
    for (const type of INPUTS) document.addEventListener(type, listen, { capture: true, passive: true });
  }));

/** A module that is asked for by the first input in a calendar, so that a page nobody touches never loads it. */
export interface OnDemand<T> {
  /**
   * For a page that has such a calendar in its markup. A press that was there before this code waits for the module, and
   * moves.
   */
  wake: () => Promise<unknown> | undefined;
  /** What the module gave, for those who cannot wait. `undefined` until it is there. */
  readonly loaded: T | undefined;
  /** Waits for the module. `undefined`: it does not arrive (offline, a deploy in between), and the calendar stands still. */
  ask: () => Promise<T | undefined>;
}

/** Makes a module wait for the first input. `load` imports it and picks what is needed from it. */
export function onDemand<T>(load: () => Promise<T>): OnDemand<T> {
  let loaded: T | undefined;
  /** Imports the module now. A failed import ends as `undefined`, never as an error. */
  const fetchNow = (): Promise<T | undefined> =>
    load().then(
      (result) => (loaded = result),
      () => undefined,
    );
  /** Imports the module at the first input. */
  const ask = (): Promise<T | undefined> => firstInput().then(fetchNow);
  const module: OnDemand<T> = {
    wake() {
      // Not `navigator.userActivation`: a page that runs a script for a test counts as active there.
      const events = performance.eventCounts;
      if (events?.get("pointerdown") || events?.get("keydown")) return fetchNow();
      void ask();
      return undefined;
    },
    get loaded() {
      return loaded;
    },
    ask,
  };
  return module;
}
