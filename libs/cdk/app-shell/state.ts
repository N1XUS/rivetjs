import type { PanelName } from "./fingers.ts";
import { OVER_BELOW } from "./sizes.ts";

/** Attributes that say whether a panel is open: beside the page, and over it. */
const OPEN = {
  menu: { beside: "data-open", over: "data-phone-open" },
  aside: { beside: "data-aside", over: "data-phone-aside" },
} as const;

/** The two panels of a shell. */
export const PANELS: readonly PanelName[] = ["menu", "aside"];

/** Answers how a shell stands, always from its attributes and its present width. */
export interface ShellState {
  /** Whether a panel lies over the page at this width, instead of beside it. */
  isOver(panel: PanelName): boolean;
  /** Whether a panel is open, in the way it is shown at this width. */
  isOpen(panel: PanelName): boolean;
  /** Whether the shell is as narrow as a phone, so that an open panel takes the page for itself. */
  isNarrow(): boolean;
  /** Finds the panel that lies open over the page, if there is one. */
  covering(): PanelName | undefined;
  /** Whether the links stand in the bar on top. */
  isTop(): boolean;
  /** Whether the menu shows its icons only. */
  isRail(): boolean;
  /** Whether the menu is hidden beside the page and can be glanced at. */
  isAway(): boolean;
  /** Tells on which side of the screen a panel lies. */
  sideOf(panel: PanelName): "left" | "right";
  /** Writes into the page whether a panel is open. */
  write(panel: PanelName, isOpen: boolean): void;
}

/** Creates the answers for one shell. */
export function createShellState(root: HTMLElement): ShellState {
  /** Finds the attribute that counts for a panel at this width. */
  const nameOf = (panel: PanelName): string => OPEN[panel][isOver(panel) ? "over" : "beside"];

  /** Tells whether a panel lies over the page. */
  const isOver = (panel: PanelName): boolean => root.clientWidth < OVER_BELOW[panel];

  /** Tells whether a panel is open at this width. */
  const isOpen = (panel: PanelName): boolean => root.hasAttribute(nameOf(panel));

  /** Tells whether the links stand in the bar on top. */
  const isTop = (): boolean => !isOver("menu") && root.getAttribute("data-links") === "top";

  /** Tells whether the menu beside the page is shut, and leaves this much of itself. */
  const isShutTo = (rest: "icon" | "offcanvas"): boolean =>
    !isOver("menu") && !isTop() && !isOpen("menu") && root.getAttribute("data-collapsible") === rest;

  /** Tells on which side of the screen a panel lies, also where text runs from right to left. */
  function sideOf(panel: PanelName): "left" | "right" {
    const isMirrored = getComputedStyle(root).direction === "rtl";
    const isAtStart = (root.getAttribute("data-side") !== "right") === (panel === "menu");
    return isAtStart === isMirrored ? "right" : "left";
  }

  return {
    isOver,
    /** Tells whether a panel over the page leaves no room to use it. */
    isNarrow: () => isOver("menu"),
    isOpen,
    /** Finds the open panel that lies over the page. */
    covering: () => PANELS.find((panel) => isOver(panel) && isOpen(panel)),
    isTop,
    /** Tells whether only the icons of the menu are left. */
    isRail: () => isShutTo("icon"),
    /** Tells whether nothing of the menu is left. */
    isAway: () => isShutTo("offcanvas"),
    sideOf,
    /** Writes the attribute that counts at this width. */
    write: (panel, open) => void root.toggleAttribute(nameOf(panel), open),
  };
}
