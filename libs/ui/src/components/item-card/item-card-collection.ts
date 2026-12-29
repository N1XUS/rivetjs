import { createContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** What a group that people walk through with the keyboard tells its cards. */
interface ItemCardCollectionContextValue {
  /** Set inside of such a group: a card is a row of a list there. */
  inCollection?: boolean;
}

/** Connects such a group with the cards inside. */
const ItemCardCollectionContext = createContext<ItemCardCollectionContextValue>({});

/**
 * Where the group leaves the component for a row before its cards are drawn. The card imports only this, so a
 * card that stands alone never loads the code of a list.
 */
const ITEM_CARD_ROW: {
  /** The card as a row, `undefined` on a page without such a group. */
  Row?: (props: any) => JSX.Element;
} = {};

export { ItemCardCollectionContext, ITEM_CARD_ROW };
export type { ItemCardCollectionContextValue };
