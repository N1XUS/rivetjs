import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { matchesSidebarShortcut, parseSidebarShortcut } from "@rivetjs/cdk/sidebar/state";
import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { remember } from "./cookies.ts";
import { cssLength } from "./length.ts";

/** Names the two panels that stand beside a page. */
export type PanelName = "menu" | "aside";

/** Whether a panel is open: fixed, followed from a signal or an accessor. */
export type OpenValue = boolean | Signal<boolean> | (() => boolean);

/** What an app decides about one panel when it creates the layout. */
export interface PanelStateProps {
  /** Whether it is open beside the page, when the app keeps that itself. */
  open?: OpenValue | undefined;
  /** Whether it is open beside the page at first. */
  defaultOpen: boolean;
  /** Called when it opens or shuts beside the page. */
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  /** Keys that open and shut it, such as `mod+b`; `null` for none. */
  shortcut: string | null;
  /** Name of the cookie that remembers it for the next visit. */
  cookie: string;
  /** Width of the layout in pixels below which it lies over the page. */
  overBelow: number;
  /** Signal of the app that says whether it lies open over the page. */
  openOver?: Signal<boolean> | undefined;
}

/** The width of a panel after a hand or a key has changed it. */
export interface PulledWidth {
  /** The new width in pixels. */
  pixels: number;
  /** The width the app asked for at that time; another one since then means that the app decides again. */
  asked: number | string | undefined;
}

/** One panel with both of its lives: beside the page, and over it on a phone. */
export interface PanelState {
  /** Whether it is open beside the page, with the callback of the app. */
  control: ControlledState<boolean>;
  /** Whether it is open over the page; always shut on arrival. */
  isOpenOver: Signal<boolean>;
  /** Whether it lies over the page, `undefined` until somebody touches the layout and it is measured. */
  isOver: Signal<boolean | undefined>;
  /** Keys that open and shut it, `null` for none. */
  shortcut: string | null;
  /** Name of the cookie that remembers it. */
  cookie: string;
  /** Width of the layout in pixels below which it lies over the page. */
  overBelow: number;
  /** The width it was pulled to. Not a signal: the moving side has written it already, the page only must not take it back. */
  pulled?: PulledWidth;
}

/** Everything the root of a layout knows; the parts read it through the context. */
export type LayoutState = Record<PanelName, PanelState>;

/** Shortcuts that a panel has answered; the same event reaches the root and the window. */
const answered = new WeakSet<Event>();

/** Creates the state of one panel. */
export const createPanelState = (props: PanelStateProps): PanelState => ({
  control: controllable<boolean>(props.open, props.defaultOpen, props.onOpenChange),
  isOpenOver: props.openOver ?? signal(false),
  isOver: signal<boolean | undefined>(undefined),
  shortcut: props.shortcut,
  cookie: props.cookie,
  overBelow: props.overBelow,
});

/** Measures whether a panel lies over the page at the width the layout has now. */
export const measureOver = (panel: PanelState, root: HTMLElement | null | undefined): boolean =>
  !!root && root.clientWidth < panel.overBelow;

/** Tells whether a panel can be seen, in the way it is shown now. */
export const isPanelOpen = (panel: PanelState): boolean =>
  panel.isOver() ? panel.isOpenOver() : panel.control.value();

/** Tells how wide a panel is: as it was pulled, unless the app has asked for something else since. */
export const widthOfPanel = (
  { pulled }: PanelState,
  asked: number | string | undefined,
): string | undefined => cssLength(pulled && pulled.asked === asked ? pulled.pixels : asked);

/**
 * Opens or shuts a panel in the way it is shown now, and remembers it when it stands beside the page. Two panels never lie over the page:
 * the one that opens there shuts the other.
 */
export function setPanelOpen(state: LayoutState, name: PanelName, isOpen: boolean, over: boolean): void {
  const panel = state[name];
  untrack(() => {
    if (over) {
      if (isOpen) state[name === "menu" ? "aside" : "menu"].isOpenOver.set(false);
      return panel.isOpenOver.set(isOpen);
    }
    setControlledValue(panel.control, isOpen);
    remember(panel.cookie, isOpen);
  });
}

/** Opens a shut panel and shuts an open one. */
export function togglePanel(state: LayoutState, name: PanelName, root: HTMLElement | null | undefined): void {
  const panel = state[name];
  const over = measureOver(panel, root);
  // Links in the bar are always there: only on a phone is there a menu to open.
  if (name === "menu" && !over && root?.getAttribute("data-links") === "top") return;
  const isOpen = untrack(() => (over ? panel.isOpenOver() : controlledValue(panel.control)));
  setPanelOpen(state, name, !isOpen, over);
}

/** Answers the keys of both panels with `toggle`; an event counts once, wherever it is heard first. */
export function answerShortcut(
  event: KeyboardEvent,
  state: LayoutState,
  toggle: (name: PanelName) => void,
): void {
  if (answered.has(event)) return;
  for (const name of ["menu", "aside"] as const) {
    const { shortcut } = state[name];
    const keys = shortcut === null ? null : parseSidebarShortcut(shortcut);
    if (!keys || !matchesSidebarShortcut(event, keys)) continue;
    answered.add(event);
    event.preventDefault();
    return toggle(name);
  }
}
