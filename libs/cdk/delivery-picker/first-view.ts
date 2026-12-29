import { pieceOf, radioOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";
import { optionColumns } from "./plan.ts";
import type { DeliveryDayView, DeliveryOptionView, DeliveryView } from "./view.ts";

/**
 * Reads what the page shows. The app may have changed something before this script came, so the page counts: `now` is what should stand
 * there, and what differs is written with the first view.
 */
export function readFirstView(root: HTMLElement, parts: DeliveryParts, now: DeliveryView): DeliveryView {
  const [day, option] = readChoice(root, parts);
  return {
    ...now,
    isFree: root.hasAttribute("data-free"),
    goal: parts.get("goal-text")?.textContent ?? "",
    days: parts.all("day").map((label, i) => readDay(label, now.days[i]!, i === day)),
    options: parts.all("option").map((label, i) => readOption(label, i === option)),
  };
}

/** Reads the places of the chosen day and option from the variables on the root, -1 for none. */
function readChoice(root: HTMLElement, parts: DeliveryParts): [day: number, option: number] {
  const [column, row] = [numberOf(root, "--delivery-option-column"), numberOf(root, "--delivery-option-row")];
  const option = column + row * optionColumns(parts.all("option").length);
  return [
    root.hasAttribute("data-none") ? -1 : numberOf(root, "--delivery-day"),
    root.hasAttribute("data-no-option") ? -1 : option,
  ];
}

/** Reads date, columns and old price of a day from the page, and takes the rest from what should stand there. */
function readDay(label: HTMLElement, now: DeliveryDayView, isChosen: boolean): DeliveryDayView {
  const old = pieceOf(label, "old");
  return {
    ...now,
    date: radioOf(label).value,
    share: numberOf(pieceOf(label, "column"), "--share"),
    oldShare: numberOf(pieceOf(label, "old-column"), "--old-share"),
    old: old?.hasAttribute("data-shown") ? (old.textContent ?? "") : "",
    isChosen,
  };
}

/** Reads whether an option is there and taken. Its words are compared with the page when they are written. */
function readOption(label: HTMLElement, isChosen: boolean): DeliveryOptionView | null {
  if (label.hasAttribute("data-none")) return null;
  return { id: "", label: "", detail: "", isFull: label.hasAttribute("data-full"), isChosen };
}

/** Reads a number from a variable in the `style` of an element, 0 without one. */
const numberOf = (element: HTMLElement | null, name: string): number =>
  Number(element?.style.getPropertyValue(name) ?? 0);
