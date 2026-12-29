import { clamp, moveFocus, springValue, targetOf } from "../gestures/index.tsx";
import type { TransactionRowController, TransactionRowOptions } from "./types.ts";
import { createWay } from "./way.ts";
import type { FindPart } from "./way.ts";

/** Gives the open head room for an amount of more than one line. Read by the style sheet. */
const AMOUNT_HEIGHT = "--transaction-row-amount-height";

const controllers = new WeakMap<Element, TransactionRowController>();
let receipts = 0;

/** Lets a line of a list turn into its receipt and back. The parts are listed in CLAUDE.md. */
export function attachTransactionRow(
  row: HTMLElement,
  options: TransactionRowOptions = {},
): TransactionRowController {
  const existing = controllers.get(row);
  if (existing) return existing;

  /** Looks a part up each time: any of them may be missing or come later. */
  const find: FindPart = (name) => row.querySelector<HTMLElement>(`[data-transaction-${name}]`);
  const way = createWay(row, find);
  let isOpen = row.hasAttribute("data-open");
  /** From the line, 0, to the receipt, 1. */
  const opening = springValue(isOpen ? 1 : 0, { pose: way.pose, precision: 0.004 });
  /** From above its place, 0, to its place in the list, 1. */
  const arrival = springValue(1, {
    pose(share) {
      const margin = (share - 1) * way.closedHeight;
      return [[row, { marginBlockStart: `${margin}px`, opacity: String(clamp(share * 1.6, 0, 1)) }]];
    },
    precision: 0.01,
  });

  /** Opens or closes the receipt. Returns whether there was anything to do. */
  function turn(next: boolean): boolean {
    const more = find("more");
    if (!more || next === isOpen) return false;
    linkParts(find);
    isOpen = next;
    if (!opening.isMoving) {
      if (next) reserveAmount();
      way.measure();
    }
    row.setAttribute("data-open", "");
    find("head")?.setAttribute("aria-expanded", String(next));
    more.toggleAttribute("inert", !next);
    move(next);
    if (next) closeOthers(row);
    return true;
  }

  /** Writes how high the amount is, before the open row is measured. */
  function reserveAmount(): void {
    const amount = find("amount");
    if (amount) row.style.setProperty(AMOUNT_HEIGHT, `${amount.offsetHeight}px`);
  }

  /** Moves to one of the ends, from wherever the row is. */
  function move(isOpening: boolean): void {
    opening.to(isOpening ? 1 : 0, {
      stiffness: isOpening ? 260 : 300,
      damping: isOpening ? 26 : 31,
      onRest() {
        if (!isOpening) forgetReceipt();
        way.clear();
      },
    });
  }

  /** Takes the place of the receipt out of the page. */
  function forgetReceipt(): void {
    row.removeAttribute("data-open");
    row.style.removeProperty(AMOUNT_HEIGHT);
  }

  /** Takes the styles of an arrival off again. */
  function clearArrival(): void {
    row.style.marginBlockStart = row.style.opacity = "";
  }

  const controller: TransactionRowController = {
    get isOpen() {
      return isOpen;
    },
    toggle(next = !isOpen) {
      if (turn(next)) options.onOpenChange?.(next);
    },
    press(event) {
      if (find("head")?.contains(targetOf(event))) controller.toggle();
    },
    key(event) {
      if (event.key !== "Escape" || !isOpen || event.defaultPrevented) return;
      event.preventDefault();
      const head = find("head");
      if (head && !head.contains(row.ownerDocument.activeElement)) moveFocus(head);
      controller.toggle(false);
    },
    arrive() {
      if (!opening.isMoving) way.measure();
      arrival.set(0);
      arrival.to(1, { stiffness: 260, damping: 28, onRest: clearArrival });
    },
    destroy() {
      opening.stop();
      arrival.stop();
      way.clear();
      clearArrival();
      if (!isOpen) forgetReceipt();
      controllers.delete(row);
    },
  };
  linkParts(find);
  controllers.set(row, controller);
  return controller;
}

/**
 * Tells a screen reader which receipt the button opens. It comes with the behaviour: an id from the server would bring the id
 * code of the framework to every page.
 */
function linkParts(find: FindPart): void {
  const [head, more] = [find("head"), find("more")];
  if (!head || !more || head.hasAttribute("aria-controls")) return;
  more.id ||= `transaction-${++receipts}`;
  head.setAttribute("aria-controls", more.id);
}

/** Closes the other open rows of the list, unless it allows several. */
function closeOthers(row: HTMLElement): void {
  const list = row.closest("[data-transaction-list]");
  if (!list || list.hasAttribute("data-multiple")) return;
  for (const other of list.querySelectorAll<HTMLElement>("[data-transaction-row][data-open]")) {
    if (other === row) continue;
    const controller = controllers.get(other);
    if (controller) controller.toggle(false);
    // Open since the server and never touched: its own handler wakes it.
    else other.querySelector<HTMLElement>("[data-transaction-head]")?.click();
  }
}
