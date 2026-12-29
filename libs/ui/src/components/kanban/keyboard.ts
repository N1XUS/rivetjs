import { cardsOf, cardWithKey, forgetPickUp, hasMoved, isOn, pickUpPlace } from "./grab.ts";
import type { CardPlace, KanbanCardMove } from "./grab.ts";
import { KANBAN_MESSAGES } from "./messages.ts";
import type { KanbanMessages, MoveMessage } from "./messages.ts";

export type { KanbanCardMove } from "./grab.ts";

const LIST = '[data-slot="kanban-card-list"]';

/** A card with its place on the page at this moment. */
interface StandingCard extends CardPlace {
  /** The element of the card itself. */
  card: HTMLElement;
  /** The list that holds the card. */
  list: HTMLElement;
  /** How many cards stand in this list. */
  total: number;
}

/** One key on a card, with all that the steps below need. */
interface CardPress {
  /** The board, which also remembers the picked-up card. */
  root: HTMLElement;
  /** The card that had the focus. */
  card: HTMLElement;
  /** Key of that card in the data of the app. */
  key: string;
  /** Where the card stands before anything moves. */
  at: StandingCard;
  /** Announcements, those of the app before ours. */
  texts: KanbanMessages;
  /** Moves a card in the data of the app. */
  onCardMove: (move: KanbanCardMove) => void;
  /** Hears where a card ended that was picked up elsewhere. */
  onCardDrop?: ((move: KanbanCardMove) => void) | undefined;
}

/** What happens to a card once the app has drawn its new place. */
interface AfterMove {
  /** Says where the card is now. */
  text: MoveMessage;
  /** Whether the card stays picked up for the next key. */
  staysPickedUp: boolean;
}

/**
 * Handles one key on a card. `board-events.ts` has checked the key and called `preventDefault`; this module loads with the
 * first key, so it gets plain values and no event.
 */
export function kanbanKey(
  root: HTMLElement,
  card: HTMLElement,
  pressed: string,
  onCardMove: (move: KanbanCardMove) => void,
  messages: Partial<KanbanMessages> | undefined,
  onCardDrop?: (move: KanbanCardMove) => void,
): void {
  const key = card.dataset.kanbanKey;
  if (!key || !isOn(root, card)) return;
  const at = findCard(root, key);
  if (!at) return;

  const press: CardPress = {
    root,
    card,
    key,
    at,
    texts: { ...KANBAN_MESSAGES, ...messages },
    onCardMove,
    onCardDrop,
  };
  const isPickedUp = root.dataset.kanbanGrabbed === key;
  if (pressed === " " || pressed === "Enter") return isPickedUp ? drop(press) : pickUp(press);
  if (!isPickedUp) return;
  if (pressed === "Escape") return putBack(press);
  const to = nextPlace(press, pressed);
  if (to && hasMoved(press.at, to)) move(press, to, { text: press.texts.moved, staysPickedUp: true });
}

/* Steps ------------------------------------------------------------------------------------------- */

/** Takes a card up and lets go of another one that was still held. */
function pickUp({ root, card, key, at, texts }: CardPress): void {
  if (root.dataset.kanbanGrabbed) release(root);
  root.dataset.kanbanGrabbed = key;
  root.dataset.kanbanFrom = JSON.stringify({ column: at.column, index: at.index });
  card.setAttribute("data-grabbed", "");
  announce(texts.pickedUp, nameOf(card, key), at);
}

/** Leaves the card where it is and tells the app when that is a new place. */
function drop({ root, card, key, at, texts, onCardDrop }: CardPress): void {
  const from = pickUpPlace(root);
  release(root);
  announce(texts.dropped, nameOf(card, key), at);
  if (hasMoved(from, at)) onCardDrop?.({ key, column: at.column, index: at.index, from });
}

/** Ends the move and brings the card back to where it was picked up. */
function putBack(press: CardPress): void {
  const { root, card, key, at, texts } = press;
  const from = pickUpPlace(root);
  release(root);
  if (hasMoved(from, at)) move(press, from, { text: texts.cancelled, staysPickedUp: false });
  else announce(texts.cancelled, nameOf(card, key), at);
}

/** Works out where an arrow key leads, or nothing when there is no column on that side. */
function nextPlace({ root, at }: CardPress, pressed: string): CardPlace | undefined {
  if (pressed === "ArrowUp") return { column: at.column, index: Math.max(0, at.index - 1) };
  if (pressed === "ArrowDown") return { column: at.column, index: Math.min(at.total - 1, at.index + 1) };
  if (pressed !== "ArrowLeft" && pressed !== "ArrowRight") return undefined;
  const forward = getComputedStyle(root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
  const lists = listsOf(root);
  const next = lists[lists.indexOf(at.list) + (pressed === forward ? 1 : -1)];
  return next && { column: next.dataset.kanbanColumn ?? "", index: Math.min(at.index, cardsOf(next).length) };
}

/** Asks the app to move the card, then finds it again on the new page. */
function move({ root, key, at, onCardMove }: CardPress, to: CardPlace, after: AfterMove): void {
  // Set before the call: the card leaves its old list inside it and loses the focus, which would drop it.
  root.dataset.kanbanMoving = "";
  // `finally`, because an app that throws must not leave the mark behind.
  try {
    onCardMove({
      key,
      column: to.column,
      index: to.index,
      from: { column: at.column, index: at.index },
    });
  } finally {
    setTimeout(() => arrive(root, key, after), 0);
  }
}

/** Gives the moved card its focus and its mark back, once the app has drawn it, and says where it is. */
function arrive(root: HTMLElement, key: string, { text, staysPickedUp }: AfterMove): void {
  delete root.dataset.kanbanMoving;
  const at = findCard(root, key);
  if (!at || isFocusTaken(root)) return release(root);
  // A drop or Escape may have come in between.
  if (staysPickedUp && root.dataset.kanbanGrabbed === key) at.card.setAttribute("data-grabbed", "");
  if (document.activeElement !== at.card) at.card.focus({ preventScroll: true });
  at.card.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  announce(text, nameOf(at.card, key), at);
}

/** Tells whether the app moved the focus on, such as into a dialog that it opened with this very move. */
function isFocusTaken(root: HTMLElement): boolean {
  const active = document.activeElement;
  if (active && active !== document.body && !root.contains(active)) return true;
  // The dialog may still be placing its focus.
  return Array.from(document.querySelectorAll("[data-rv-contain]")).some((scope) => !scope.contains(root));
}

/** Lets go of the picked-up card, on the board and on the card. */
function release(root: HTMLElement): void {
  const key = root.dataset.kanbanGrabbed;
  forgetPickUp(root);
  if (key) cardWithKey(root, key)?.removeAttribute("data-grabbed");
}

/* Finding ----------------------------------------------------------------------------------------- */

/** Lists the columns of the board in the order they stand. */
const listsOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(LIST)).filter((list) => isOn(root, list));

/** Finds a card and its place, or nothing when the app has taken it away. */
function findCard(root: HTMLElement, key: string): StandingCard | undefined {
  const card = cardWithKey(root, key);
  const list = card?.closest<HTMLElement>(LIST);
  if (!card || !list) return undefined;
  const cards = cardsOf(list);
  return {
    card,
    list,
    column: list.dataset.kanbanColumn ?? "",
    index: cards.indexOf(card),
    total: cards.length,
  };
}

/* Words ------------------------------------------------------------------------------------------- */

/** Reads the name of a card for an announcement, its key when it has none. */
const nameOf = (card: HTMLElement, key: string): string => card.getAttribute("aria-label") ?? key;

/** Reads the title of a column for an announcement, its id when it has none. */
function columnName(list: HTMLElement): string {
  const column = list.closest('[data-slot="kanban-column"]');
  const title = column?.querySelector('[data-slot="kanban-column-title"]')?.textContent?.trim();
  return title || (list.dataset.kanbanColumn ?? "");
}

/** Says a text about a card and its place to screen readers. */
function announce(text: MoveMessage, name: string, at: StandingCard): void {
  const message = text(name, columnName(at.list), at.index + 1, at.total);
  void import("@rivetjs/cdk/live-announcer").then((announcer) => announcer.announce(message, "polite"));
}
