import { createColumns } from "./columns.ts";
import { pieceOf, radioOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";
import type { DeliveryTexts } from "./texts.ts";
import type { Turns } from "./turns.ts";
import type { DeliveryPickerOptions } from "./types.ts";
import type { DeliveryDayView, DeliveryView } from "./view.ts";

/** The letters of the old price are gone by then, and those of the new one come. */
const FREE = 90;
/** The old price comes when the new one has left its place. */
const OLD_PRICE = 240;

/** What the days are written with. */
interface Tools {
  /** The options of the picker, asked whether it can be used. */
  options: DeliveryPickerOptions;
  /** Finds the days on the page. */
  parts: DeliveryParts;
  /** Changes the prices letter by letter. */
  texts: DeliveryTexts;
  /** Lets one day change after the other. */
  turns: Turns;
}

/** Writes the days of a view: fields, names, columns and prices. */
export function createDays({ options, parts, texts, turns }: Tools) {
  const columns = createColumns(turns);

  /** Sets the radio button of a day, which is what a form and a screen reader get. */
  const writeRadio = (label: HTMLElement, day: DeliveryDayView): void => {
    const radio = radioOf(label);
    radio.value = day.date;
    radio.checked = day.isChosen;
    radio.disabled = !day.isOpen || Boolean(options.isDisabled);
    radio.setAttribute("aria-label", day.label);
    label.toggleAttribute("data-closed", !day.isOpen);
  };

  /** Moves both columns, that of the price and that of the old price behind it. */
  const moveColumns = (
    label: HTMLElement,
    day: DeliveryDayView,
    was: DeliveryDayView | undefined,
    wait: number,
  ): void => {
    const [column, oldColumn] = [pieceOf(label, "column"), pieceOf(label, "old-column")];
    const [from, fromOld] = [was?.share ?? 0, was?.oldShare ?? 0];
    columns.move(column, { name: "--share", from, to: day.share, wait });
    if (day.oldShare && !fromOld) columns.uncover(oldColumn, day.oldShare, wait);
    else columns.move(oldColumn, { name: "--old-share", from: fromOld, to: day.oldShare, wait });
  };

  /** Shows or hides the crossed out price. It never stands there together with the price that is on its way down. */
  const writeOldPrice = (label: HTMLElement, old: string, wait: number): void => {
    const element = pieceOf(label, "old");
    if (!element) return;
    if (old) element.textContent = old;
    const isThere = Boolean(old);
    turns.run(element, isThere ? wait + OLD_PRICE : 0, () => element.toggleAttribute("data-shown", isThere));
  };

  /** Gives a day the colour of a free one, once the letters of its price have changed. */
  const markFree = (label: HTMLElement, isFree: boolean, wait: number): void => {
    if (label.hasAttribute("data-free") === isFree && !turns.isWaiting(label)) return;
    turns.run(label, wait + FREE, () => label.toggleAttribute("data-free", isFree));
  };

  return {
    /** Writes what differs from the view before. `waitOf` says how many ms a day waits for its turn. */
    write(now: DeliveryView, before: DeliveryView, waitOf: (index: number) => number): void {
      const labels = parts.all("day");
      labels.forEach((label, i) => {
        const day = now.days[i];
        if (!day) return;
        const was = before.days[i];
        const wait = waitOf(i);
        writeRadio(label, day);
        if (was?.date !== day.date) writeDate(label, day);
        moveColumns(label, day, was, wait);
        texts.write(pieceOf(label, "price"), day.price, { wait, amount: day.value });
        markFree(label, now.isFree && day.isOpen, wait);
        if (was?.old !== day.old) writeOldPrice(label, day.old, wait);
      });
      writeCircleDates(parts, labels, now);
    },
  };
}

/** Writes the names of a day, for a place that has got another date. */
function writeDate(label: HTMLElement, { weekday, number }: DeliveryDayView): void {
  const [weekdayPiece, numberPiece] = [pieceOf(label, "weekday"), pieceOf(label, "number")];
  if (weekdayPiece) weekdayPiece.textContent = weekday;
  if (numberPiece) numberPiece.textContent = number;
}

/** Writes the dates that are seen in the circle. A day without a number of ours gets none there. */
function writeCircleDates(parts: DeliveryParts, labels: HTMLElement[], view: DeliveryView): void {
  const dates = parts.get("lit")?.children ?? [];
  labels.forEach((label, i) => {
    const date = dates[i];
    const text = pieceOf(label, "number") ? (view.days[i]?.number ?? "") : "";
    if (date && date.textContent !== text) date.textContent = text;
  });
}
