import { createChange } from "./change.ts";
import type { Change } from "./change.ts";
import { refocus } from "./focus.ts";
import { createParts, isNamed, SCENE_OR_PART } from "./parts.ts";
import { createProgress } from "./progress.ts";
import { createPulls } from "./pulls.ts";
import type { Pulls } from "./pulls.ts";
import { createSizes } from "./sizes.ts";
import type { ScenesController, ScenesOptions } from "./types.ts";
import { createWords } from "./words.ts";

const controllers = new WeakMap<HTMLElement, ScenesController>();

/** Loads the pictures of a hidden scene: one that waits until it is seen would come in empty. */
function loadPictures(scene: HTMLElement): void {
  if (!scene.hidden) return;
  for (const image of scene.querySelectorAll<HTMLImageElement>("img[loading=lazy]")) image.loading = "eager";
}

/** Tells whether two lists hold the same scenes. */
const isSameList = (a: HTMLElement[], b: HTMLElement[]): boolean =>
  a.length === b.length && a.every((each) => b.includes(each));

/** Springs named scenes from any one to any other, in the markup described in CLAUDE.md. */
export function attachScenes(root: HTMLElement, options: ScenesOptions = {}): ScenesController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const parts = createParts(root);
  const { view } = parts;
  const progress = createProgress(parts, options, () => change);
  const change: Change = createChange(parts, {
    progress,
    onMeasure: (shapes) => sizes.watchItems(shapes),
    onRest: (scene) => options.onRest?.(scene),
  });
  const pulls: Pulls = createPulls(parts, { change, progress, options, go: (scene) => go(scene, true) });
  const sizes = createSizes(parts, change, pulls.isHeld);
  const words = createWords(parts, change.scene);

  const met = new WeakSet<HTMLElement>();
  /** Gets to know a scene. One that comes later waits like the others until it is asked for. */
  const meet = (scene: HTMLElement, isFirst: boolean): void => {
    if (met.has(scene)) return;
    met.add(scene);
    if (!isFirst && !isNamed(scene, change.scene())) scene.hidden = true;
    loadPictures(scene);
    words.watch(scene);
    sizes.watchScene(scene);
  };
  /** Reads what is there now, scenes and parts may come and go. */
  const refresh = (isFirst = false): void => {
    parts.find();
    pulls.find();
    for (const scene of parts.scenes()) meet(scene, isFirst);
  };

  /** Springs to a scene. `isForced` also starts when it is the one on show. */
  const go = (name: string, isForced = false): void => {
    const previous = change.scene();
    if (name === previous && !isForced) return;
    refresh();
    pulls.cancel();
    const active = root.ownerDocument.activeElement;
    progress.keepFor(name);
    change.to(name);
    if (previous === name) return;
    refocus(parts, active, name);
    words.announce(previous);
  };

  /** Scenes that belong to the name that shows. */
  const onShow = (): HTMLElement[] => parts.scenes().filter((each) => isNamed(each, change.scene()));
  /** Tells whether a node is, or holds, a scene or a part. */
  const isScene = (node: Node): boolean =>
    node instanceof view.HTMLElement &&
    (node.matches(SCENE_OR_PART) || node.querySelector(SCENE_OR_PART) !== null);
  const arrivals = new MutationObserver((records) => {
    if (!records.some((record) => [...record.addedNodes, ...record.removedNodes].some(isScene))) return;
    const before = onShow();
    refresh();
    const now = onShow();
    // While a finger holds, the end of the pull shows what is there then.
    if (pulls.isHeld() || isSameList(now, before)) return;
    const active = root.ownerDocument.activeElement;
    const scene = change.scene();
    go(scene, true);
    if (before.length || !now.length) return;
    // It was asked for before it was there.
    refocus(parts, active, scene);
    words.announce("");
  });

  refresh(true);
  arrivals.observe(root, { childList: true, subtree: true });
  change.measure();
  sizes.watchItems(change.rested());

  const controller: ScenesController = {
    get scene() {
      return change.scene();
    },
    get isMoving() {
      return change.moving().length > 0;
    },
    go: (name) => go(name),
    press: pulls.press,
    cancel: pulls.cancel,
    destroy() {
      pulls.destroy();
      sizes.destroy();
      words.destroy();
      arrivals.disconnect();
      change.destroy();
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
