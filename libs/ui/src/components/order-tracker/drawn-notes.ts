import type { OrderNoteView } from "@rivetjs/cdk/order-tracker";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** The notes as they stand in their rows, which may be older than the news. */
export interface DrawnNotes {
  /** Gives the notes, for an app that draws them. */
  read: () => readonly OrderNoteView[];
  /** Puts other notes into the rows. Notes that say the same change nothing. */
  write: (notes: readonly OrderNoteView[]) => void;
}

/** Holds the notes in the rows. `version` counts their changes, and is missing when nobody can read them. */
export function createDrawnNotes(
  first: readonly OrderNoteView[],
  version: Signal<number> | undefined,
): DrawnNotes {
  let drawn = first;
  const notes: DrawnNotes = {
    read() {
      version?.();
      return drawn;
    },
    write(next) {
      if (!version || drawn === next) return;
      const isNew = JSON.stringify(drawn) !== JSON.stringify(next);
      drawn = next;
      if (isNew) version.set(untrack(version) + 1);
    },
  };
  return notes;
}
