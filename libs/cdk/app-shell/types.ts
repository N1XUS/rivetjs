import type { PanelName } from "./fingers.ts";

/** What the page wants to know of its shell, and what only the page knows. */
export interface AppShellOptions {
  /** Called when a person opens or shuts a panel. `isOver` tells that it lies over the page, as on a phone. */
  onOpenChange?: (panel: PanelName, isOpen: boolean, isOver: boolean) => void;
  /** Called while the edge of a panel is pulled, and once more with `isEnd` when it stands. */
  onWidthChange?: (panel: PanelName, width: number, isEnd: boolean) => void;
  /**
   * Called when the name of an item should be read beside its icon, and with nothing when it should go. Show it with a tooltip; pages of an
   * item come with its name themselves.
   */
  onName?: (item: HTMLElement | undefined, name: string) => void;
  /** What scrolls below the bar on top. @default the page part when it scrolls, else the document */
  scroller?: () => HTMLElement | null;
}

/** The moving side of a shell, for buttons and shortcuts of an app. */
export interface AppShellController {
  /** Whether a panel is open, in the way it is shown at this width. */
  isOpen: (panel: PanelName) => boolean;
  /** Whether a panel lies over the page at this width, instead of beside it. */
  isOver: (panel: PanelName) => boolean;
  /** Opens or shuts a panel, with its way. */
  setOpen: (panel: PanelName, isOpen: boolean) => void;
  /** Opens a shut panel and shuts an open one. */
  toggle: (panel: PanelName) => void;
  /** Answers a press, a key or a scroll down that came before this code did: a pulled edge, a finger on a panel, a bar that hides. */
  take: (event: Event) => void;
  /** Takes the page as it is now without a way, after a change that nothing else tells. */
  update: () => void;
  /** Stops everything and leaves the page to its stylesheet. */
  destroy: () => void;
}

export type { PanelName };
