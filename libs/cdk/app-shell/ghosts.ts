import { cloneWithoutIds } from "../gestures/utils.ts";
import { zoomOf } from "./places.ts";

/** Milliseconds in which what the bar has no room for fades away. */
const GO = 160;

/** Pictures of things that have no place in the new layout and fade where they stood. */
export interface Ghosts {
  /** Leaves a picture of an element at the place it had in the window. */
  leave(element: HTMLElement, place: DOMRect): void;
  /** Takes away all pictures that are still there. */
  drop(): void;
}

/** Makes a picture of an element that no part of the shell takes for the element itself. */
function pictureOf(element: HTMLElement): HTMLElement {
  const picture = cloneWithoutIds(element);
  for (const part of [picture, ...picture.querySelectorAll("*")])
    for (const { name } of [...part.attributes])
      if (name.startsWith("data-shell")) part.removeAttribute(name);
  picture.inert = true;
  picture.ariaHidden = "true";
  picture.setAttribute("data-shell-ghost", "");
  return picture;
}

/** Creates the fading pictures of a shell. They lie in its root, over the page and under the bar. */
export function createGhosts(root: HTMLElement): Ghosts {
  let ghosts: HTMLElement[] = [];
  return {
    /** Lets a picture fade at the place in the root the element had in the window. */
    leave(element, { left, top, width, height }) {
      const ghost = pictureOf(element);
      const zoom = zoomOf(root);
      const from = root.getBoundingClientRect();
      Object.assign(ghost.style, {
        display: "flex",
        position: "absolute",
        inset: `${(top - from.top) / zoom}px auto auto ${(left - from.left) / zoom}px`,
        width: `${width / zoom}px`,
        height: `${height / zoom}px`,
        margin: "0",
        zIndex: "4",
        pointerEvents: "none",
      });
      root.append(ghost);
      ghosts.push(ghost);
      const fade = ghost.animate({ opacity: [1, 0] }, { duration: GO, easing: "ease-out", fill: "forwards" });
      fade.onfinish = () => ghost.remove();
    },
    /** Takes the pictures away before another way begins. */
    drop() {
      for (const ghost of ghosts) ghost.remove();
      ghosts = [];
    },
  };
}
