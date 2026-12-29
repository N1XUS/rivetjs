import {
  gridListBlur,
  gridListFocus,
  gridListItemClick,
  gridListItemFocus,
  gridListItemKeyDown,
  gridListItemKeyUp,
  gridListItemPointerCancel,
  gridListItemPointerDown,
  gridListItemPointerUp,
  gridListKeyDown,
  gridListKeyDownCapture,
  gridListMouseDown,
  listStateView,
} from "@rivetjs/cdk/grid-list/behaviour";
import type {
  AriaGridListItemOptions,
  AriaGridListOptions,
  GridListStateLike,
} from "@rivetjs/cdk/grid-list/behaviour";

import { CARD } from "./grab.ts";
import type { KanbanSelectableList } from "./list-selection.ts";

/** The events a selectable list listens to for all of its cards. */
export type KanbanListEvent =
  | "keydown"
  | "keyup"
  | "focusin"
  | "focusout"
  | "mousedown"
  | "pointerdown"
  | "pointerup"
  | "pointercancel"
  | "click";

/** What every handler below works with. */
interface ListEventScope {
  /** The list that heard the event. */
  list: HTMLElement;
  /** How the list reacts to keys, for the GridList behaviour. */
  options: AriaGridListOptions;
  /** The rendered cards with their selection, for the GridList behaviour. */
  view: GridListStateLike<unknown>;
  /** The card the event came from, `null` between cards. */
  row: AriaGridListItemOptions | null;
}

/** Where on the screen a press began, to tell a click from a drag. */
interface PressStart {
  /** Distance from the left edge of the window. */
  x: number;
  /** Distance from the top edge of the window. */
  y: number;
}

/** A press that went further than this many pixels was a drag. */
const DRAG_DISTANCE = 4;
const pressStarts = new WeakMap<Element, PressStart>();

/** Handles one event of the list for its cards. The event may be a stand-in that remembers its `currentTarget`. */
export function kanbanListEvent(
  type: KanbanListEvent,
  event: Event,
  list: HTMLElement,
  { state, shared, escapeKeyBehavior, onAction }: KanbanSelectableList,
): void {
  const view = listStateView(state, shared, list) as GridListStateLike<unknown>;
  HANDLERS[type](event as never, {
    list,
    options: { id: state.id, ref: list, escapeKeyBehavior, onAction },
    view,
    row: rowOf(view, cardOf(list, state.id, event.target)),
  });
}

/** What the list does for each event, with the port of React Aria's GridList. */
const HANDLERS: Record<KanbanListEvent, (event: never, scope: ListEventScope) => void> = {
  keydown(event: KeyboardEvent, { options, view, row }) {
    if (gridListKeyDownCapture(event as never, options, view)) return;
    if (row) gridListItemKeyDown(event as never, row, view);
    if (!event.cancelBubble) gridListKeyDown(event as never, options, view);
  },
  keyup(event, { view, row }) {
    if (row) gridListItemKeyUp(event, row, view);
  },
  focusin(event, { options, view, row }) {
    if (row) gridListItemFocus(event, row, view);
    gridListFocus(event, options, view);
  },
  focusout(event, { options, view }) {
    gridListBlur(event, options, view);
  },
  mousedown(event, { options, view }) {
    gridListMouseDown(event, options, view);
  },
  pointerdown(event: PointerEvent, { list, view, row }) {
    pressStarts.set(list, { x: event.clientX, y: event.clientY });
    if (row) gridListItemPointerDown(event as never, row, view);
  },
  pointerup(event, { list, view, row }) {
    if (!row) return;
    if (wasDragged(list, event)) gridListItemPointerCancel(event, row, view);
    else gridListItemPointerUp(event, row, view);
  },
  pointercancel(event, { view, row }) {
    if (row) gridListItemPointerCancel(event, row, view);
  },
  click(event, { list, view, row }) {
    if (row && !wasDragged(list, event)) gridListItemClick(event, row, view);
  },
};

/** Tells whether the last press on the list moved too far to select a card. */
function wasDragged(list: Element, event: MouseEvent): boolean {
  const start = pressStarts.get(list);
  return !!start && Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y) > DRAG_DISTANCE;
}

/** Finds the card of this very list that an event came from. */
function cardOf(list: HTMLElement, id: string, target: EventTarget | null): HTMLElement | null {
  const card = (target as Element | null)?.closest?.<HTMLElement>(CARD) ?? null;
  return card && card.getAttribute("data-collection") === id && list.contains(card) ? card : null;
}

/** Describes a card the way the GridList behaviour wants its rows. */
function rowOf(view: GridListStateLike<unknown>, card: HTMLElement | null): AriaGridListItemOptions | null {
  const key = card?.getAttribute("data-key");
  const node = key == null ? null : view.collection.getItem(key);
  return node && card ? { node, ref: card } : null;
}
