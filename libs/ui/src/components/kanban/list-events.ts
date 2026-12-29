import { BOARD, CARD } from "./grab.ts";
import { retryableLoad } from "./lazy.ts";
import type { KanbanSelectableList } from "./list-selection.ts";
import type { KanbanListEvent } from "./selection.ts";

/** Keys that select or move the focus, which must not scroll the page while their code loads. */
const SELECT_KEY = /^( |Enter|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/;

let selection: typeof import("./selection.ts") | undefined;
/** Loads the code for selection with the first event, so that other boards never pay for it. */
const loadSelection = retryableLoad(() => import("./selection.ts"));

/** Hands an event of a selectable list to the code for it. Events during the load run after it, in their order. */
export function handleListEvent(type: KanbanListEvent, event: Event, list: KanbanSelectableList): void {
  const element = event.currentTarget as HTMLElement;
  if (selection) return selection.kanbanListEvent(type, event, element, list);
  const kept = keepCurrentTarget(event, element);
  void loadSelection().then((loaded) => {
    selection = loaded;
    loaded.kanbanListEvent(type, kept, element, list);
  });
}

/** Handles a key of a selectable list and holds the page still until the code for it is there. */
export function handleListKey(event: KeyboardEvent, list: KanbanSelectableList): void {
  const target = event.target as Element;
  if (!selection && SELECT_KEY.test(event.key) && (target === event.currentTarget || target.matches(CARD)))
    event.preventDefault();
  handleListEvent("keydown", event, list);
}

/** Tells whether a key belongs to moving the card: Enter, and every key while the card is picked up. */
export function isKeyOfMove(event: KeyboardEvent): boolean {
  const card = (event.target as Element).closest?.<HTMLElement>(CARD);
  if (!card) return false;
  const board = card.closest<HTMLElement>(BOARD);
  return event.key === "Enter" || board?.dataset.kanbanGrabbed === card.dataset.kanbanKey;
}

/** Wraps an event that is read later, because the browser clears its `currentTarget` after the dispatch. */
function keepCurrentTarget(event: Event, currentTarget: HTMLElement): Event {
  const handler: ProxyHandler<Event> = {
    get(target, name) {
      if (name === "currentTarget") return currentTarget;
      const value = Reflect.get(target, name) as unknown;
      return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  };
  return new Proxy(event, handler);
}
