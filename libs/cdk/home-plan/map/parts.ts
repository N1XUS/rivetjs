import { middleOf } from "../plan.ts";
import type { HomePlanShape } from "../plan.ts";
import type { MapCamera } from "./camera.ts";

/**
 * Creates the placing of the parts that lie over a map. At rest their own styles say where they are; `translate` is only written while
 * the camera moves.
 */
export function createMapParts(
  root: HTMLElement,
  plan: HomePlanShape,
): (camera: MapCamera, width: number, height: number) => void {
  const zones = plan.garden?.zones ?? [];
  let wasMoving = false;

  return (camera, width, height) => {
    const { isMoving } = camera;
    if (!isMoving && !wasMoving) return;
    wasMoving = isMoving;

    /** Moves a part from where its styles put it to where the camera sees it. */
    const move = (
      part: HTMLElement,
      [restX, restY]: readonly [number, number],
      [x, y]: readonly [number, number],
    ): void => {
      part.style.translate = isMoving ? `${x - width / 2 - restX}px ${y - height / 2 - restY}px` : "";
    };

    for (const part of root.querySelectorAll<HTMLElement>("[data-home-map-part]")) {
      const id = part.dataset.homeMapPart;
      const room = plan.rooms.find((one) => one.id === id);
      const own = room ?? zones.find((one) => one.id === id);
      if (!own) continue;
      const middle = middleOf(own.box);
      // The page put rooms where `home` shows them, zones where `garden` does.
      move(part, camera.restAt(room ? "home" : "garden", ...middle), camera.at(...middle));
    }
    // The page has put markers where they are in the view the camera goes to.
    for (const marker of root.querySelectorAll<HTMLElement>("[data-home-map-marker]")) {
      const [x = 0, y = 0] = (marker.dataset.at ?? "").split(" ").map(Number);
      const z = Number(marker.dataset.height ?? 0);
      move(marker, camera.restAt(camera.place, x, y, z), camera.at(x, y, z));
    }
  };
}
