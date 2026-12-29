import type { AppShellController } from "@rivetjs/cdk/app-shell";
import { batch } from "@rivetjs/reactivity";

import { COOKIES, remember } from "./cookies.ts";
import { createRowNames } from "./row-names.ts";
import type { RowNameProps, RowNames } from "./row-names.ts";
import { measureOver, setPanelOpen } from "./state.ts";
import type { LayoutState, PanelName } from "./state.ts";

/** What connects the signals of a layout with the module that moves its parts. */
export interface LayoutEngine {
  /** Fetches the module and connects it, once. The press or key that asked for it is answered as soon as it is there. */
  wake: (cause?: Cause) => Promise<void>;
  /**
   * Makes a change that should be seen moving. While the module is on its way the change waits for it, for a moment at most; without a
   * touch before it, or with the module there, it is made at once.
   */
  whenReady: (change: () => void) => void;
  /** Disconnects the module when the layout leaves the page. */
  destroy: () => void;
}

/** What the engine needs from the root of a layout. */
interface EngineOptions {
  /** Both panels with their signals. */
  state: LayoutState;
  /** The element of the layout. */
  root: () => HTMLElement | null | undefined;
  /** Tells the app how wide a panel is while its edge is pulled. */
  onWidthChange: (panel: PanelName, width: number, isEnd: boolean) => void;
  /** Called before anything is measured or changed, with the element as people see it. */
  onUse: (root: HTMLElement) => void;
  /** Reads what the app wants of the tooltips beside the icons, `false` for none. */
  tooltip: () => RowNameProps | false | undefined;
}

/** Cookie that keeps the width of each panel. */
const WIDTH_COOKIES: Record<PanelName, string> = { menu: COOKIES.menuWidth, aside: COOKIES.asideWidth };

/** Finds the edge that a hand pulls to make a panel wider. */
export const edgeOf = (root: HTMLElement, panel: PanelName): HTMLElement | null =>
  root.querySelector(`[data-shell-edge="${panel}"]`);

/** Copies how far each edge can be pulled to where the module looks for it. */
function writeLimits(root: HTMLElement): void {
  for (const panel of ["menu", "aside"] as const) {
    const { least, most } = edgeOf(root, panel)?.dataset ?? {};
    if (least) root.style.setProperty(`--shell-${panel}-min`, least);
    if (most) root.style.setProperty(`--shell-${panel}-max`, most);
  }
}

/** Finds what scrolls below the bar when that is not the whole document. */
const scrollerOf = (root: HTMLElement): HTMLElement | null =>
  root.dataset.scroll === "page" ? null : root.querySelector<HTMLElement>("[data-shell-page]");

/** Keys that move the edge of a panel. */
const EDGE_KEYS = ["ArrowLeft", "ArrowRight", "Home", "End", "Enter"];

/** Tells whether a key is meant for the edge of a panel. */
const isEdgeKey = (event: KeyboardEvent): boolean =>
  EDGE_KEYS.includes(event.key) && !!(event.target as Element).closest("[data-shell-edge]");

/** A press on the page, a key, or a scroll. */
type Cause = Event;

/** Where presses and keys wait for the module. */
interface WaitingRoom {
  /** Lets an event wait. A press leaves when its pointer is up again, but a pull at an edge stays whole. */
  push: (event: Cause) => void;
  /** Hands out what still waits, in the order it came. */
  empty: () => Cause[];
}

/** Longest time in ms after the first touch that a change waits for the module. Later than this a press feels lost. */
const LONGEST_WAIT = 200;

/** What a pointer does after its press. */
const WAYS = ["pointermove", "pointerup", "pointercancel"] as const;

/**
 * Keeps the presses and keys that come before the module does. A press that has ended meanwhile is forgotten, except at an edge: there its
 * last place and its end are kept too, so that a whole pull counts.
 */
function createWaitingRoom(): WaitingRoom {
  let waiting: Cause[] = [];
  /** Tells whether something that waits came from this pointer. */
  const isFrom = (early: Cause, { pointerId }: PointerEvent): early is PointerEvent =>
    early instanceof PointerEvent && early.pointerId === pointerId;

  /** Follows a pointer whose press waits. */
  function follow(event: PointerEvent): void {
    const own = waiting.filter((early) => isFrom(early, event));
    const last = own.at(-1);
    if (!last || last.type === "pointerup" || last.type === "pointercancel") return;
    const isPull = !!(own[0]!.target as Element).closest("[data-shell-edge]");
    const isMove = event.type === "pointermove";
    if (isPull) {
      if (isMove && last.type === "pointermove") waiting.splice(waiting.indexOf(last), 1);
      waiting.push(event);
    } else if (!isMove) waiting = waiting.filter((early) => !isFrom(early, event));
  }

  return {
    /** Keeps an event, and watches where a press goes. */
    push(event) {
      if (waiting.includes(event)) return;
      if (!waiting.length) for (const way of WAYS) window.addEventListener(way, follow, true);
      waiting.push(event);
    },
    /** Hands out what is left, and stops watching. */
    empty() {
      for (const way of WAYS) window.removeEventListener(way, follow, true);
      return waiting.splice(0);
    },
  };
}

/** Creates the connection. Nothing is fetched and nothing runs before `wake`. */
export function createLayoutEngine(options: EngineOptions): LayoutEngine {
  const { state, root, onWidthChange, tooltip } = options;
  let controller: AppShellController | undefined;
  let observer: ResizeObserver | undefined;
  let names: RowNames | undefined;
  let connected: Promise<void> | undefined;
  /** Ends when the module is there, when it could not be fetched, or when it took too long. */
  let ready: Promise<unknown> | undefined;
  let isGone = false;
  const early = createWaitingRoom();

  /** Notes for both panels whether they lie over the page now. */
  function measure(): void {
    batch(() => {
      for (const panel of [state.menu, state.aside]) panel.isOver.set(measureOver(panel, root()));
    });
  }

  /** Loads the module and hands it the element. */
  async function connect(element: HTMLElement): Promise<void> {
    const { attachAppShell } = await import("@rivetjs/cdk/app-shell");
    if (isGone) return;
    writeLimits(element);
    names = createRowNames(element, tooltip);
    controller = attachAppShell(element, {
      scroller: () => scrollerOf(element),
      onName: names.show,
      onOpenChange: (panel, isOpen, over) => setPanelOpen(state, panel, isOpen, over),
      onWidthChange(panel, width, isEnd) {
        edgeOf(element, panel)?.setAttribute("aria-valuenow", `${Math.round(width)}`);
        if (isEnd) remember(WIDTH_COOKIES[panel], Math.round(width));
        onWidthChange(panel, width, isEnd);
      },
    });
    for (const event of early.empty()) controller.take(event);
  }

  /** Keeps a press or a key of an edge until the module is there. */
  function keep(cause: Cause): void {
    if (controller) return;
    if (cause instanceof KeyboardEvent) {
      if (!isEdgeKey(cause)) return;
      cause.preventDefault();
    }
    early.push(cause);
  }

  /** Watches the width from now on, and has the module fetched. */
  function start(element: HTMLElement): Promise<void> {
    options.onUse(element);
    measure();
    observer = new ResizeObserver(measure);
    observer.observe(element);
    const connecting = connect(element);
    const isLate = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));
    ready = Promise.race([connecting.catch(() => {}), isLate]);
    return connecting;
  }

  return {
    /** Connects the moving side once, and hands back the same promise later. */
    wake(cause) {
      if (cause) keep(cause);
      const element = root();
      if (!element) return Promise.resolve();
      return (connected ??= start(element));
    },
    /** Holds a change back until its way can be shown. */
    whenReady(change) {
      const element = root();
      if (element) options.onUse(element);
      if (controller || !ready) change();
      else void ready.then(change);
    },
    /** Lets go of the page and stops everything that watches it. */
    destroy() {
      isGone = true;
      observer?.disconnect();
      controller?.destroy();
      names?.destroy();
    },
  };
}
