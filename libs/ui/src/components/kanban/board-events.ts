import { CARD, cardsOf, cardWithKey, forgetPickUp, hasMoved, pickUpPlace } from "./grab.ts";
import type { KanbanCardMove } from "./grab.ts";
import { retryableLoad } from "./lazy.ts";
import type { KanbanMessages } from "./messages.ts";

/** What the app gave the board for moves with the keyboard. */
export interface BoardMoves {
  /** Moves a card in the data of the app, one step at a time. */
  onCardMove: (move: KanbanCardMove) => void;
  /** Hears once where a card ended that was picked up elsewhere. */
  onCardDrop?: ((move: KanbanCardMove) => void) | undefined;
  /** Replaces our English announcements, all of them or some. */
  messages?: Partial<KanbanMessages> | undefined;
}

const MOVE_KEY = /^( |Enter|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/;

let keyboard: typeof import("./keyboard.ts") | undefined;
/** Loads the code for keyboard moves with the first key, so that no board pays for it earlier. */
const loadKeyboard = retryableLoad(() => import("./keyboard.ts"));

/** Tells whether a key on a card is for moving it, so that the page must not scroll. */
function isMoveKey(event: KeyboardEvent, root: HTMLElement, card: HTMLElement): boolean {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return false;
  if (!MOVE_KEY.test(event.key) || !card.matches?.(CARD)) return false;
  if (event.key === " " || event.key === "Enter") return true;
  const isPickedUp = root.dataset.kanbanGrabbed === card.dataset.kanbanKey;
  // The key before this one may be the pick-up, while its code still loads.
  const mayBePickedUp = !keyboard && loadKeyboard.pending();
  return isPickedUp || mayBePickedUp;
}

/** Handles a key on a card of the board. Keys pressed during the load run after it, in their order. */
export function handleMoveKey(event: KeyboardEvent, moves: BoardMoves): void {
  const root = event.currentTarget as HTMLElement;
  const card = event.target as HTMLElement;
  if (!isMoveKey(event, root, card)) return;
  event.preventDefault();
  const { key } = event;
  /** Hands the key over; the event itself is spent when the code comes late. */
  const run = (code: typeof import("./keyboard.ts")): void =>
    code.kanbanKey(root, card, key, moves.onCardMove, moves.messages, moves.onCardDrop);
  if (keyboard) return run(keyboard);
  void loadKeyboard().then((loaded) => {
    keyboard = loaded;
    run(loaded);
  });
}

/** Drops a picked-up card where it is when it loses the focus, by Tab or a press elsewhere. */
export function dropOnFocusOut(event: FocusEvent, { onCardDrop }: BoardMoves): void {
  const root = event.currentTarget as HTMLElement;
  const key = root.dataset.kanbanGrabbed;
  const isMoving = root.dataset.kanbanMoving !== undefined;
  const next = event.relatedTarget as HTMLElement | null;
  if (!key || isMoving || next?.dataset?.kanbanKey === key) return;

  const from = pickUpPlace(root);
  forgetPickUp(root);
  const card = cardWithKey(root, key);
  card?.removeAttribute("data-grabbed");
  const list = card?.parentElement;
  const column = list?.dataset.kanbanColumn;
  if (!onCardDrop || !card || !list || column === undefined) return;
  const index = cardsOf(list).indexOf(card);
  if (hasMoved(from, { column, index })) onCardDrop({ key, column, index, from });
}
