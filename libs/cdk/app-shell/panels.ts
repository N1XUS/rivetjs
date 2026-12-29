import type { PanelName } from "./fingers.ts";
import type { Aim } from "./follow.ts";
import { isLaidOut, partOf } from "./parts.ts";
import type { Stage } from "./stage.ts";
import { isAtWindow, windowsIn } from "./windows.ts";

/** The parts that can be shut away, and are hidden from eyes and keys when they are. */
const PANELS: readonly PanelName[] = ["menu", "aside"];
/** What of a panel travels, so its way tells whether the panel does. */
const SIDES = ["x", "width"] as const;

/** Finds what tells the way of a panel: itself, its regions, and the pieces its ground is made of. A card moves by its ground alone. */
const travellersOf = (panel: HTMLElement): HTMLElement[] => [
  panel,
  ...panel.querySelectorAll<HTMLElement>(":scope > *, :scope > * > i"),
];

/**
 * Marks a panel with `data-moving` while it is on its way. A closed panel is `visibility: hidden` in the stylesheet, so no key gets into
 * it; without this mark it would vanish at the first picture of closing. One that is shut and stays where it is gets no mark, whatever
 * another look changes in it: its shadow would show at the edge of the screen.
 */
export function addPanels(root: HTMLElement, stage: Stage, isOpen: (panel: PanelName) => boolean): void {
  /** Tells whether the place or the width of an element is not the one it goes to. */
  const isAway = (element: HTMLElement): boolean =>
    SIDES.some((side) => {
      const value = stage.followers.valueOf(element, side);
      return !!value && Math.abs(value.place - value.goal) > 0.5;
    });

  /** Tells whether the stylesheet hides a panel, as it does with a shut one that has arrived. */
  const isHidden = (panel: HTMLElement): boolean => getComputedStyle(panel).visibility === "hidden";

  /** Tells whether the shell is getting another look. */
  const isChangingLook = (): boolean => root.hasAttribute("data-changing-look");

  /** Tells whether the menu is marked as on its way. */
  const isMarked = (): boolean => !!partOf(root, "menu")?.hasAttribute("data-moving");
  /** Whether the menu was on its way before the change. */
  let wasMarked = false;
  /** Panels that were open or on their way after the last change. */
  const seen = new Set<PanelName>();

  /**
   * Tells whether a panel is shut and stays there. One that is not followed itself, like the links of a bar alone, has no way of its own to
   * look at: it leaves when it was seen until now. Another look may keep a shut one elsewhere, which is no way either.
   */
  function isWaiting(name: PanelName, panel: HTMLElement): boolean {
    if (isOpen(name) || !isHidden(panel)) return false;
    if (isChangingLook() && !seen.has(name)) return true;
    return stage.followers.valueOf(panel, "x") ? !isAway(panel) : !seen.has(name);
  }

  /** Marks a panel that has a way to go, and remembers whether it can be seen. */
  function mark(name: PanelName, panel: HTMLElement): void {
    const isMoving = !isWaiting(name, panel) && travellersOf(panel).some(isAway);
    panel.toggleAttribute("data-moving", isMoving);
    if (isMoving || isOpen(name)) seen.add(name);
    else seen.delete(name);
  }

  /** Takes the marks away: the stylesheet has the panels as they are at rest. */
  const unmark = (): void => PANELS.forEach((name) => partOf(root, name)?.removeAttribute("data-moving"));

  /**
   * Tells how a group without room in a narrow menu, or what holds it, takes the change of its height. When it comes, or has gone, that is no
   * way. In between it goes where the rows above take it.
   */
  function aimOfWindow(): Aim {
    const comes = !wasMarked && isOpen("menu");
    return isMarked() && !comes ? "here" : "still";
  }

  /**
   * Reads heights again after the marks have changed. Such a group is as high as ever while the menu is on its way and gives its room back at
   * the end: what is below goes there meanwhile, what holds the group must not jump by its height.
   */
  function readMarked(): void {
    if (!windowsIn(root).length || (!wasMarked && !isMarked())) return;
    const aim = aimOfWindow();
    stage.followers.readAgain((element) => (isAtWindow(element) ? aim : "rest"));
  }

  stage.add({
    /** Lets places be read as they are at rest, also when the last way is not over. */
    prepare() {
      wasMarked = isMarked();
      if (windowsIn(root).length) unmark();
    },
    /** Shows every panel that has a way to go. */
    read() {
      for (const name of PANELS) {
        const panel = partOf(root, name);
        if (panel && isLaidOut(panel)) mark(name, panel);
      }
      readMarked();
    },
    /** Leaves both panels to the stylesheet. */
    rest() {
      wasMarked = isMarked();
      unmark();
      PANELS.forEach((name) => isOpen(name) || seen.delete(name));
      readMarked();
    },
  });
}
