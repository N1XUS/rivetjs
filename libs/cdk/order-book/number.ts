import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import type { OrderBookOptions } from "./types.ts";

/** A change of a number that is rolled digit by digit. */
interface NumberChange {
  /** The number that is on show now. */
  from: number;
  /** The number that comes in its place. */
  to: number;
  /** The new number as text. */
  text: string;
  /** Color of the digits while they roll. @default the color of the text */
  tint?: string;
}

/** Writes a number at once, and ends a roll that is still on its way. */
export function writeNumber(element: HTMLElement, text: string): void {
  stopNumberRoll(element);
  if (element.textContent !== text) element.textContent = text;
}

/** Rolls the digits of a number that changed. All of them go one way, up or down with the value. */
export function rollTo(element: HTMLElement, change: NumberChange, options: OrderBookOptions): void {
  const { from, to, text, tint } = change;
  rollNumber(element, text, {
    value: to,
    previousValue: from,
    decimal: options.decimal ?? ".",
    motion: "step",
    tint,
  });
}
