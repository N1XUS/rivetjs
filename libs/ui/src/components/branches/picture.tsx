import { attachBranches, branchesView } from "@rivetjs/cdk/branches";
import type { BranchesController, BranchesOptions, BranchesPick, BranchesView } from "@rivetjs/cdk/branches";
import { ownPart } from "@rivetjs/cdk/gestures";
import { computed, untrack } from "@rivetjs/reactivity";

import type { BranchesRootProps } from "./root.tsx";

/** What the picture is made from, and who hears about a merge. */
interface PictureSources {
  /** The live props of the root, read at the moment they are needed. */
  props: BranchesRootProps;
  /** The element of the root, once it is in the page. */
  root: () => HTMLElement | undefined;
  /** Names of the merged branches that are put away. */
  folded: () => readonly string[];
  /** The commit that is open, by id. */
  opened: () => string | null;
  /** Hears which merge is being chosen with the keys, `null` when none is. */
  onPick: (pick: BranchesPick | null) => void;
}

/** The picture that is shown, and the motion from one to the next. */
export interface Picture {
  /** What stands where, for what the app has now. */
  view: () => BranchesView;
  /** The motion of the graph that is in the page now, made when it is needed first. */
  attach: () => BranchesController | undefined;
  /** Moves the page to a picture. Run it in a client effect that reads `view`. */
  show: (view: BranchesView) => void;
  /** Whether a commit has been open since the page came. */
  wasOpened: (id: string) => boolean;
  /** Ends the motion for good, with the component. */
  destroy: () => void;
}

/** Works out the picture, and holds the motion of the graph that shows it. */
export function createPicture({ props, root, folded, opened, onPick }: PictureSources): Picture {
  let controller: BranchesController | undefined;
  /** The graph that the controller belongs to. An app may take it away and draw it again. */
  let attachedTo: Element | null = null;
  /** What the page shows. The motion begins there, with the change that woke it still to come. */
  let shown: BranchesView | undefined;
  let isGone = false;
  const everOpened = new Set<string>();

  /** What the motion needs. The props are read when it asks, never tracked. */
  const optionsFor = (first: BranchesView): BranchesOptions => {
    const options: BranchesOptions = {
      view: first,
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get onMerge() {
        return untrack(() => props.onMerge);
      },
      onPick,
    };
    return options;
  };

  /** Finds the graph and gives it its motion, a new one when the graph is new. */
  const attach = (): BranchesController | undefined =>
    untrack(() => {
      const element = root();
      if (!element || !shown) return undefined;
      const graph = ownPart(element, "[data-branches]", "[data-branches-graph]");
      if (graph !== attachedTo) {
        controller?.destroy();
        controller = undefined;
        attachedTo = graph;
      }
      if (!graph) return undefined;
      controller ??= attachBranches(element, optionsFor(shown));
      return controller;
    });

  const view = computed((): BranchesView => {
    const open = opened();
    const next = branchesView({
      commits: props.commits,
      branches: props.branches,
      current: props.current,
      mainBranch: props.mainBranch,
      folded: folded(),
      opened: open,
      openRows: props.openRows,
    });
    // Read before the page changes: this is the last moment to see what leaves.
    if (shown) attach()?.before(next);
    if (open !== null) everOpened.add(open);
    shown = next;
    return next;
  });

  const picture: Picture = {
    view,
    attach,
    show(next) {
      if (!attach()) return;
      // The rows of this run are in the page after it.
      queueMicrotask(() => {
        if (!isGone) attach()?.refresh(next);
      });
    },
    wasOpened: (id) => everOpened.has(id),
    destroy() {
      isGone = true;
      controller?.destroy();
    },
  };
  return picture;
}
