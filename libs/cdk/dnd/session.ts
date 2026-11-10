// Ported from react-spectrum (packages/react-aria/src/dnd/DragManager.ts: `useDragSession`, `isVirtualDragging`),
// Apache-2.0, © Adobe.
// Rivet: the keyboard / screen reader drag session signal on its own, so a collection's drop-indicator wiring
// (`./collection.tsx`) reads it without importing the drag manager (`./drag-manager.ts` writes it). A page whose
// collection has no `dragAndDropHooks` then ships none of the drag session code.
import { signal } from "@rivetjs/reactivity";
import type { DragSession } from "./drag-manager.ts";

/** The current drag session (written by `./drag-manager.ts`). */
export const session = signal<DragSession | null>(null);

/** The current drag session (an accessor: bindings reading it update when a session starts / ends). */
export function useDragSession(): () => DragSession | null {
  return session;
}

/** @private */
export function isVirtualDragging(): boolean {
  return !!session();
}
