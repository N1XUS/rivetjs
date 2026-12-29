import { wakeDrawing } from "../effects/loop.ts";
import { attachDrag, clamp, targetOf } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { Highlight } from "./highlight.ts";
import { stoppedMerge } from "./history.ts";
import type { Merging } from "./merging.ts";
import { spring } from "./motion.ts";
import { branchAt, branchOf, measure, nameOf } from "./scene.ts";
import type { MovingName, Scene } from "./scene.ts";
import type { BranchesOptions } from "./types.ts";

/** A finger that drags a name onto another one. */
export interface NameDrag extends Gesture {
  /** Whether a name is held now. */
  readonly isOn: boolean;
  /** Scrolls the list while a name is held at its edge. Returns whether it has scrolled. */
  scrollOn: (seconds: number) => boolean;
  /** The list has scrolled under the finger. */
  followScroll: () => void;
  /** The picture has changed: finds the goals again, or lets go of a name that is no longer there. */
  refresh: () => void;
}

/** A place in pixels of the pointer. */
interface Pixels {
  /** From the left edge of the window. */
  x: number;
  /** From the top edge of the window. */
  y: number;
}

/** A name that the held one can be let go over. */
interface Goal {
  /** The name as it is drawn. */
  name: MovingName;
  /** Its height in pixels, read at the press and not on every move. */
  height: number;
}

/** The name that is held, and how far it has come. */
interface Held {
  /** The name as it is drawn. */
  name: MovingName;
  /** Name of the branch it belongs to. */
  from: string;
  /** Where the name was when it was taken: it may have been on its way back. */
  start: Pixels;
  /** How far the finger has moved since. */
  way: Pixels;
  /** Where the finger is on the screen. */
  pointer: Pixels;
  /** Corner of the sheet on the screen, read again after a scroll. */
  corner: Pixels;
  /** How far the list was scrolled at the start. */
  scrollStart: number;
  /** How far the list is scrolled now. */
  scroll: number;
  /** The names it can be let go over. */
  goals: readonly Goal[];
}

/** How near a name has to come to another one, in pixels. */
const REACH = 46;
/** How much wider than itself a name can be hit, on each side. */
const GOAL_MARGIN = 60;
/** The list scrolls when a name is dragged this close to its edge. */
const SCROLL_EDGE = 36;
/** How fast it scrolls, for every pixel beyond that. */
const SCROLL_SPEED = 14;
/** How a name flies back when it is let go. */
const FLY_BACK = spring(22, 0.85);

/** Listens to fingers on the names of a graph. */
export function attachNameDrag(
  scene: Scene,
  options: BranchesOptions,
  highlight: Highlight,
  merging: Merging,
): NameDrag {
  const { motion, parts } = scene;
  const { graph, root, sheet } = parts;
  let held: Held | undefined;
  /** The name that was pressed. The first move can already be over another one. */
  let pressed: string | undefined;

  /** Finds the names that the held one can be let go over. */
  const findGoals = (from: string): Goal[] =>
    merging.goalsOf(from).flatMap((branch) => {
      const name = nameOf(scene, branch);
      return name ? [{ name, height: name.element.offsetHeight }] : [];
    });

  /** Reads where the sheet stands on the screen. */
  function readCorner(): Pixels {
    const { left, top } = sheet.getBoundingClientRect();
    return { x: left, y: top };
  }

  /** Puts the name under the finger, and lights the goal that is close to it. */
  function followFinger({ corner, from, goals, name, pointer, scroll, scrollStart, start, way }: Held): void {
    const { zoom } = scene;
    motion.set(name.dragX, start.x + way.x / zoom);
    motion.set(name.dragY, start.y + way.y / zoom + scroll - scrollStart);
    highlight.showMerge(
      from,
      closestGoal(goals, (pointer.x - corner.x) / zoom, (pointer.y - corner.y) / zoom),
    );
    wakeDrawing(graph);
  }

  /** Safari does not focus a button that is pressed, so the key can go to the page. */
  function onEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    gesture.cancel();
  }
  /** Listens to Escape anywhere on the page, or no more. */
  const listenEscape = (isOn: boolean): void =>
    root.ownerDocument[isOn ? "addEventListener" : "removeEventListener"](
      "keydown",
      onEscape as EventListener,
      true,
    );

  const gesture = attachDrag(sheet, {
    canStart(event) {
      pressed = branchAt(targetOf(event));
      return (
        !options.isDisabled && !!options.onMerge && !stoppedMerge(scene.view) && !!nameOf(scene, pressed)
      );
    },
    onStart(event) {
      const from = pressed!;
      const name = nameOf(scene, from);
      if (!name) return;
      merging.stop();
      measure(scene);
      const { scrollTop } = graph;
      held = {
        name,
        from,
        start: { x: name.dragX.at, y: name.dragY.at },
        way: { x: 0, y: 0 },
        pointer: { x: event.clientX, y: event.clientY },
        corner: readCorner(),
        scrollStart: scrollTop,
        scroll: scrollTop,
        goals: findGoals(from),
      };
      name.element.setAttribute("data-held", "");
      sheet.setAttribute("data-dragging", "");
      highlight.lookAt([from]);
      listenEscape(true);
    },
    onMove({ x, y }, event) {
      if (!held) return;
      held.way = { x, y };
      held.pointer = { x: event.clientX, y: event.clientY };
      followFinger(held);
    },
    onEnd({ isCancelled }) {
      if (!held) return;
      const { from, name } = held;
      const { into } = highlight;
      held = undefined;
      listenEscape(false);
      highlight.showMerge(from, undefined);
      highlight.lookAt(undefined);
      name.element.removeAttribute("data-held");
      sheet.removeAttribute("data-dragging");
      motion.go(name.dragX, 0, { pull: FLY_BACK });
      motion.go(name.dragY, 0, { pull: FLY_BACK });
      wakeDrawing(graph);
      if (into !== undefined && !isCancelled) merging.merge(from, into);
    },
  });

  const drag: NameDrag = {
    press: gesture.press,
    cancel: gesture.cancel,
    destroy() {
      gesture.destroy();
      listenEscape(false);
    },
    get isOn() {
      return !!held;
    },
    scrollOn: (seconds) => !!held && scrollAtEdge(graph, held.pointer.y, seconds),
    followScroll() {
      if (!held) return;
      held.corner = readCorner();
      held.scroll = graph.scrollTop;
      followFinger(held);
    },
    refresh() {
      if (!held) return;
      if (nameOf(scene, held.from) === held.name) held.goals = findGoals(held.from);
      else gesture.cancel();
    },
  };
  return drag;
}

/** Finds the branch whose name is close enough to a place on the sheet. */
function closestGoal(goals: readonly Goal[], x: number, y: number): string | undefined {
  let best: string | undefined;
  let least = REACH;
  for (const { height, name } of goals) {
    const { key, left, top, width } = name;
    const aside = Math.max(0, left - GOAL_MARGIN - x, x - left - width - GOAL_MARGIN);
    const far = Math.abs(y - top - height / 2) + aside;
    if (far >= least) continue;
    best = branchOf(key);
    least = far;
  }
  return best;
}

/** Scrolls a box while something is held at its upper or lower edge. Returns whether it has moved. */
function scrollAtEdge(box: HTMLElement, y: number, seconds: number): boolean {
  if (box.scrollHeight <= box.clientHeight) return false;
  const { bottom, top } = box.getBoundingClientRect();
  const over = Math.max(0, y - bottom + SCROLL_EDGE) - Math.max(0, top + SCROLL_EDGE - y);
  if (!over) return false;
  const was = box.scrollTop;
  box.scrollTop = was + clamp(over, -SCROLL_EDGE, SCROLL_EDGE) * SCROLL_SPEED * seconds;
  return box.scrollTop !== was;
}
