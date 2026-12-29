import { untrack } from "@rivetjs/reactivity";

/** Our own texts that change, by the name in their `data-card-…` attribute. */
type PieceName = "digits" | "code" | "line" | "turn-text" | "freeze-text";

/** Finds a text of ours, `null` when the app has left it out or draws something else there. */
export type FindPiece = (name: PieceName) => HTMLElement | null;

/** Creates the lookup. It asks the page each time, because an app may bring a part later. */
export const createFindPiece =
  (root: () => HTMLElement | null | undefined): FindPiece =>
  (name) =>
    untrack(root)?.querySelector<HTMLElement>(`[data-card-${name}]`) ?? null;
