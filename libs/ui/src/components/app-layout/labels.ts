/** Words that the layout says itself, most of them only to screen readers. */
export interface AppLayoutLabels {
  /** Name of the menu among the landmarks of the page. */
  menu: string;
  /** Name of the button that opens and shuts the menu. */
  menuButton: string;
  /** Name of the panel on the other side. */
  aside: string;
  /** Name of the button that opens and shuts the panel on the other side. */
  asideButton: string;
  /** Name of the edge that makes the menu wider. */
  resizeMenu: string;
  /** Name of the edge that makes the panel on the other side wider. */
  resizeAside: string;
  /** The item that holds the links without room on top. */
  more: string;
  /** Name of the arrow beside a link that has pages of its own. */
  expand: string;
}

/** English words, used where an app gives none. */
export const DEFAULT_LABELS: AppLayoutLabels = {
  menu: "Main",
  menuButton: "Menu",
  aside: "Details",
  asideButton: "Details panel",
  resizeMenu: "Resize menu",
  resizeAside: "Resize details panel",
  more: "More",
  expand: "Show pages",
};
