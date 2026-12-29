/** Says something about one card; `position` counts from 1. */
export type MoveMessage = (card: string, column: string, position: number, total: number) => string;

/** Screen reader texts of keyboard moves (`position` is 1-based). */
export interface KanbanMessages {
  /** Card description (`aria-describedby` of every card). */
  instructions: string;
  /** Card description in a selectable `.CardList` (Space selects there, so Enter picks up). */
  selectionInstructions: string;
  /** Said when Space or Enter picks a card up. */
  pickedUp: (card: string, column: string, position: number, total: number) => string;
  /** Said after each step with an arrow key. */
  moved: (card: string, column: string, position: number, total: number) => string;
  /** Said when the card is dropped with Space or Enter. */
  dropped: (card: string, column: string, position: number, total: number) => string;
  /** Said when Escape has brought the card back. */
  cancelled: (card: string, column: string, position: number, total: number) => string;
}

/** Our English texts, used where the app gives none. */
export const KANBAN_MESSAGES: KanbanMessages = {
  instructions:
    "Press Space to pick up the card. Then use the arrow keys to move it, Space to drop it, Escape to cancel.",
  selectionInstructions:
    "Press Space to select the card, Enter to pick it up. Then use the arrow keys to move it, Enter to drop it, Escape to cancel.",
  pickedUp: (card, column, position, total) =>
    `Picked up ${card}. ${column}, position ${position} of ${total}.`,
  moved: (card, column, position, total) => `${card}: ${column}, position ${position} of ${total}.`,
  dropped: (card, column, position, total) =>
    `Dropped ${card} in ${column}, position ${position} of ${total}.`,
  cancelled: (card, column, position, total) =>
    `Move cancelled. ${card} is back in ${column}, position ${position} of ${total}.`,
};
