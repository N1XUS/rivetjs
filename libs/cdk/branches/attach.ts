import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { moveFocus } from "../gestures/index.tsx";
import { drawDot, drawLine, drawName, drawWords } from "./draw.ts";
import { attachListeners } from "./events.ts";
import { createHighlight } from "./highlight.ts";
import { handleKey } from "./keys.ts";
import { createLeaving } from "./leaving.ts";
import { createMerging } from "./merging.ts";
import { attachNameDrag } from "./name-drag.ts";
import { paint } from "./paint.ts";
import { createRing } from "./ring.ts";
import { createScene, findParts, measure, nameOf } from "./scene.ts";
import { scrollToCommit } from "./scroll-to-commit.ts";
import { createTabStop } from "./tab-stop.ts";
import type { GraphParts } from "./scene.ts";
import type { BranchesController, BranchesOptions } from "./types.ts";

const controllers = new WeakMap<Element, BranchesController>();

/** Lets a graph move from picture to picture, and names be dragged. `undefined` when there is no graph in the root now. */
export function attachBranches(root: HTMLElement, options: BranchesOptions): BranchesController | undefined {
  const parts = findParts(root);
  if (!parts) return undefined;
  const existing = controllers.get(parts.graph);
  if (existing) return existing;
  const controller = createController(parts, options);
  controllers.set(parts.graph, controller);
  return controller;
}

/** Puts the parts of the behaviour together for one graph. */
function createController(parts: GraphParts, options: BranchesOptions): BranchesController {
  const { graph, list, root } = parts;
  const scene = createScene(parts, options.view);
  const leaving = createLeaving(scene);
  const ring = createRing(scene);
  const highlight = createHighlight(scene);
  /** Whether the next picture was asked for here, so that the list scrolls to it. */
  let isFollowed = false;
  /** Lets the list scroll to the current commit of the next picture. */
  const follow = (): void => void (isFollowed = true);
  const merging = createMerging(scene, options, highlight, follow);
  const drag = attachNameDrag(scene, options, highlight, merging);
  const tabStop = createTabStop(scene);
  const stopListening = attachListeners({ parts, highlight, merging, drag, tabStop });

  /** Draws everything that can be on the move. */
  function draw(): void {
    for (const commit of scene.near) {
      drawDot(scene, commit);
      drawWords(scene, commit);
    }
    for (const line of scene.nearLines) drawLine(scene, line);
    for (const name of scene.names.values()) drawName(scene, name);
    ring.draw();
    highlight.draw();
  }

  /** Gives the focus back to a name whose row was drawn anew, or to the current branch when it is gone. */
  function restoreFocus(): void {
    const held = leaving.takeFocus();
    if (held === undefined || list.contains(root.ownerDocument.activeElement)) return;
    moveFocus((nameOf(scene, held) ?? nameOf(scene, scene.view.current))?.element);
  }

  paint(scene, options.view, leaving, ring);
  ring.draw();
  tabStop.keep();
  startDrawing(graph, {
    interval: 0,
    draw(seconds) {
      const isMoving = scene.motion.step(seconds);
      draw();
      return isMoving || drag.scrollOn(seconds);
    },
    resize() {
      measure(scene);
      for (const name of scene.names.values()) if (!name.isCopy) name.left = name.element.offsetLeft;
    },
  });

  const controller: BranchesController = {
    press: drag.press,
    cancel() {
      drag.cancel();
      merging.stop();
    },
    before: leaving.before,
    refresh(next) {
      if (next === scene.view) return merging.check();
      const { tip } = ring;
      paint(scene, next, leaving, ring);
      drag.refresh();
      merging.check();
      draw();
      wakeDrawing(graph);
      tabStop.keep();
      restoreFocus();
      if (!isFollowed || ring.tip === tip) return;
      isFollowed = false;
      scrollToCommit(scene, ring.tip);
    },
    follow,
    key: (event) => handleKey(event, list, merging),
    startMerge: merging.start,
    pick: merging.choose,
    destroy() {
      drag.destroy();
      stopListening();
      stopDrawing(graph);
      scene.motion.clear();
      highlight.lookAt(undefined);
      leaving.destroy();
      controllers.delete(graph);
    },
  };
  return controller;
}
