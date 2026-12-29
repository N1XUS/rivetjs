/** Matches one card of a board, which carries its key. */
export const CARD = '[data-slot="kanban-card"]';

/** Matches a whole board, which may stand inside a card of another one. */
export const BOARD = '[data-slot="kanban"]';

/** A place on the board where a card stands or goes. */
export interface CardPlace {
  /** Id of the column, the `data` of its `.CardList`. */
  column: string;
  /** Place among the other cards of this column, from 0. */
  index: number;
}

/** A request to move a card with the keyboard, for your data to follow. */
export interface KanbanCardMove extends CardPlace {
  /** Key of the card, the `data` of its `.Card`. */
  key: string;
  /** Where the card was before this step. */
  from: CardPlace;
}

/** Lists the cards of one column in the order they stand. */
export const cardsOf = (list: Element): HTMLElement[] =>
  Array.from(list.children).filter((child): child is HTMLElement => child.matches(CARD));

/** Tells whether an element belongs to this board and not to one inside it. */
export const isOn = (root: HTMLElement, element: Element): boolean => element.closest(BOARD) === root;

/** Finds a card by its key: a move may have made a new element of it. */
export const cardWithKey = (root: HTMLElement, key: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>(CARD)).find(
    (card) => card.dataset.kanbanKey === key && isOn(root, card),
  );

/** Tells where the picked-up card stood at first, `null` when none is picked up. */
export const pickUpPlace = (root: HTMLElement): CardPlace | null =>
  JSON.parse(root.dataset.kanbanFrom ?? "null") as CardPlace | null;

/** Forgets on the board that a card is picked up. The mark on the card itself stays. */
export const forgetPickUp = (root: HTMLElement): void => {
  delete root.dataset.kanbanGrabbed;
  delete root.dataset.kanbanFrom;
};

/** Tells whether a card has come away from the place where it was picked up. */
export const hasMoved = (from: CardPlace | null, to: CardPlace): from is CardPlace =>
  !!from && (from.column !== to.column || from.index !== to.index);
