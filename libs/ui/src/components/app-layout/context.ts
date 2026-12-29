import { createContext, useContext } from "@rivetjs/reactivity";

import type { AppLayoutLabels } from "./labels.ts";
import type { LayoutState, PanelName } from "./state.ts";

/**
 * What a component of yours inside `AppLayout` can read and do. A change right after the first touch of the page waits a moment, 200 ms at
 * most, for the module that moves the panels.
 */
export interface AppLayoutControls {
  /** Whether the menu is open, beside the page or over it. */
  isOpen: () => boolean;
  /** Whether the panel on the other side is open. */
  isAsideOpen: () => boolean;
  /** Whether the menu lies over the page, as on a phone. Known from the first touch on, before that `false`. */
  isPhone: () => boolean;
  /** Opens or shuts the menu. */
  setOpen: (isOpen: boolean) => void;
  /** Opens a shut menu and shuts an open one. */
  toggle: () => void;
  /** Opens or shuts the panel on the other side. */
  setAsideOpen: (isOpen: boolean) => void;
  /** Opens the shut panel on the other side and shuts the open one. */
  toggleAside: () => void;
  /** Shuts the menu where it lies over the page; beside the page it stays. Call it after a choice in the menu. */
  closeMenu: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface AppLayoutContextValue extends AppLayoutControls {
  /** Both panels with their signals. */
  state: LayoutState;
  /** The element of the layout, once it stands on the page. */
  root: () => HTMLElement | null | undefined;
  /** Whether the links stand in the bar on top in a window. */
  isOnTop: () => boolean;
  /** The width a panel begins with, in pixels, for screen readers. */
  usualWidth: (panel: PanelName) => number;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof AppLayoutLabels>(key: K) => AppLayoutLabels[K];
  /** Fetches the moving side and connects it, at the first touch of anybody; kept when it is there. */
  wake: (cause?: Event) => Promise<void>;
  /** Makes a change once its way can be shown, a moment later at most. */
  whenReady: (change: () => void) => void;
}

/** Carries the layout to its parts, `null` outside of one. */
export const AppLayoutContext = createContext<AppLayoutContextValue | null>(null);

/** Reads the layout around a part, and names the part when there is none. */
export function useLayoutContext(part: string): AppLayoutContextValue {
  const context = useContext(AppLayoutContext);
  if (!context) throw new Error(`${part} outside AppLayout`);
  return context;
}

/** Reads and changes the layout around your component. */
export const useAppLayout = (): AppLayoutControls => useLayoutContext("useAppLayout");
