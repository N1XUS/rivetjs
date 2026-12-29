import type { Highlight } from "./highlight.ts";
import type { Merging } from "./merging.ts";
import type { NameDrag } from "./name-drag.ts";
import { branchAt } from "./scene.ts";
import type { GraphParts } from "./scene.ts";
import { commitOf } from "./tab-stop.ts";
import type { TabStop } from "./tab-stop.ts";

/** What the listeners of a graph work with. */
interface ListenerContext {
  /** The elements that are listened to. */
  parts: GraphParts;
  /** Lets other branches step back under a mouse. */
  highlight: Highlight;
  /** Its choice ends when the focus leaves the list. */
  merging: Merging;
  /** Goes along when the list scrolls under a finger. */
  drag: NameDrag;
  /** Follows the focus from row to row. */
  tabStop: TabStop;
}

/** Listens to the mouse, the focus and the scrolling of a graph. Returns what ends it. */
export function attachListeners({ drag, highlight, merging, parts, tabStop }: ListenerContext): () => void {
  const { graph, list } = parts;
  const listeners = new AbortController();
  const { signal } = listeners;
  /** Tells whether a drag or a choice has the highlight for itself. */
  const isBusy = (): boolean => drag.isOn || !!merging.picked;

  graph.addEventListener("scroll", drag.followScroll, { passive: true, signal });
  list.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType !== "mouse" || isBusy()) return;
      const branch = branchAt(event.target as Element);
      if (branch !== undefined) highlight.lookAt([branch]);
      else if (highlight.isOn) highlight.lookAt(undefined);
    },
    { signal },
  );
  list.addEventListener("pointerleave", () => !isBusy() && highlight.isOn && highlight.lookAt(undefined), {
    signal,
  });
  list.addEventListener(
    "focusin",
    (event) => {
      const target = event.target as Element;
      if (target.hasAttribute("data-branches-press")) tabStop.set(commitOf(target));
    },
    { signal },
  );
  list.addEventListener(
    "focusout",
    (event) => !list.contains(event.relatedTarget as Node | null) && merging.stop(),
    {
      signal,
    },
  );
  return () => listeners.abort();
}
