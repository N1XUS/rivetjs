import type { Leaving } from "./leaving.ts";
import { spring, valueAt } from "./motion.ts";
import { branchOf } from "./scene.ts";
import type { MovingName, Scene } from "./scene.ts";

/** Where a name stands on the page at rest. */
type Seat = Pick<MovingName, "key" | "element" | "left" | "top" | "width" | "rest">;

/** How a name grows to its full size: a little over it and back. */
const GROW = spring(24, 0.7);
/** How a name shrinks that leaves. */
const SHRINK = spring(30);
/** Milliseconds before a new name shows, after its commit. */
const NEW_NAME_WAIT = 160;

/** Reads the names and fold buttons of the page. Each goes to its new place from where it was seen. */
export function moveNames(scene: Scene, leaving: Leaving): void {
  const { names, parts } = scene;
  const found = new Set<string>();
  const elements = parts.list.querySelectorAll<HTMLElement>("[data-branches-name], [data-branches-fold]");
  for (const element of elements) {
    const seat = readSeat(scene, element);
    const known = names.get(seat.key);
    found.add(seat.key);
    if (known && !known.isCopy) moveName(scene, known, seat);
    else bringName(scene, known, seat);
  }
  for (const name of names.values()) if (!found.has(name.key) && !name.isCopy) sendName(scene, leaving, name);
}

/** Reads the place of a name or a fold button. */
function readSeat({ view }: Scene, element: HTMLElement): Seat {
  const row = element.closest<HTMLElement>("[data-branches-row]")!;
  const branch = element.getAttribute("data-branches-name");
  return {
    key: branch === null ? `fold ${element.getAttribute("data-branches-fold")}` : `name ${branch}`,
    element,
    left: element.offsetLeft,
    top: row.offsetTop + element.offsetTop,
    width: element.offsetWidth,
    rest: view.places.get(row.getAttribute("data-branches-row")!)?.y ?? 0,
  };
}

/** Lets a name go to another row, or to another place beside the others. */
function moveName({ motion }: Scene, name: MovingName, seat: Seat): void {
  const seenAt = name.left + name.x.at;
  Object.assign(name, seat);
  if (Math.abs(seenAt - seat.left) > 0.5) {
    name.x.at = seenAt - seat.left;
    motion.go(name.x, 0);
  }
  motion.go(name.y, seat.rest);
  motion.go(name.size, 1, { pull: GROW });
}

/** Lets a name appear. One whose copy is still on its way out comes back from there. */
function bringName(scene: Scene, leaver: MovingName | undefined, seat: Seat): void {
  const { isFirst, motion, names } = scene;
  const back = leaver && leaver.size.at > 0.05 ? leaver : undefined;
  leaver?.element.remove();
  const name: MovingName = {
    ...seat,
    isCopy: false,
    x: valueAt(back ? back.left + back.x.at - seat.left : 0),
    y: valueAt(back ? back.y.at : seat.rest),
    size: valueAt(back?.size.at ?? (isFirst ? 1 : 0), 0.004),
    dragX: leaver?.dragX ?? valueAt(0),
    dragY: leaver?.dragY ?? valueAt(0),
  };
  if (leaver) motion.stop(leaver.x, leaver.y, leaver.size);
  names.set(seat.key, name);
  motion.go(name.x, 0);
  motion.go(name.y, seat.rest);
  motion.go(name.size, 1, { pull: GROW, wait: back ? 0 : NEW_NAME_WAIT });
}

/** Lets a name go. That of a merged branch goes into the merge. */
function sendName({ motion, names, view }: Scene, leaving: Leaving, name: MovingName): void {
  const { key, left, top, width } = name;
  const copy = leaving.nameCopy(key);
  if (!copy) {
    motion.stop(name.x, name.y, name.size, name.dragX, name.dragY);
    names.delete(key);
    return;
  }
  name.isCopy = true;
  name.element = copy;
  copy.style.cssText += `;position:absolute;margin:0;left:${left}px;top:${top}px;width:${width}px`;
  leaving.add(copy);
  const merge = view.lines.get(branchOf(key))?.mergedBy;
  const goal = merge === undefined ? undefined : view.places.get(merge);
  if (goal) motion.go(name.y, goal.y);
  motion.go(name.size, 0, {
    pull: SHRINK,
    onRest() {
      copy.remove();
      if (names.get(key) === name) names.delete(key);
    },
  });
}
