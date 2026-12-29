import { holderOf, moveFocus } from "../gestures/index.tsx";
import type { LayerParts } from "./parts.ts";

/** Keeps focus and screen readers with the layer while the card is away. Returns the switch for it. */
export function createReach(parts: LayerParts): (isAway: boolean) => void {
  const { root, back, card, title } = parts;
  /** Made inert here. What the app has made inert stays its own. */
  const hushed = new Set<HTMLElement>();

  /** Makes the content of the card inert. A title that stays in sight can still be used. */
  const hush = (): void => {
    const keeper = parts.isFold() ? title : null;
    for (const child of card.children as HTMLCollectionOf<HTMLElement>) {
      if (child.inert || child === keeper) continue;
      child.inert = true;
      hushed.add(child);
    }
  };

  /** Gives back what was made inert here. */
  const release = (): void => {
    for (const child of hushed) child.inert = false;
    hushed.clear();
  };

  return (isAway) => {
    const holder = holderOf(root.ownerDocument);
    const hadFocus = card.contains(holder) || parts.close()?.contains(holder);
    if (isAway) hush();
    else release();
    if (hadFocus) moveFocus(isAway ? (parts.close() ?? back) : (parts.trigger() ?? title));
  };
}
