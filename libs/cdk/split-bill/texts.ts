import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { pick } from "./ledger.ts";
import type { Ledger } from "./ledger.ts";
import type { BillParts, Part } from "./parts.ts";
import type { SplitBillOptions } from "./types.ts";

/** The sum rolls first, and the first person whose part has changed so many milliseconds later. */
const AFTER_SUM = 70;
/** From one changed person to the next, in milliseconds. */
const EACH_PERSON = 65;
/** From one digit to the next, in milliseconds. */
const EACH_DIGIT = 26;

/** A number that rolls to another one. */
interface Roll {
  /** The text that holds the number. */
  element: Part;
  /** The new amount, in the smallest unit. */
  value: number;
  /** The amount that stands there now. */
  previousValue: number;
  /** When it begins, in milliseconds. Without it all digits follow a finger at once. */
  delay?: number;
}

/** Writes what everybody pays, and what a screen reader says about the lines and the people. */
export function createTexts(parts: () => BillParts, options: SplitBillOptions, ledger: Ledger) {
  let written: readonly number[] = [...ledger.amounts];
  let writtenTotal = options.total;

  /** Rolls the digits of one text. */
  const roll = ({ element, value, previousValue, delay }: Roll): void => {
    if (!element) return;
    rollNumber(element, options.format(value), {
      value,
      previousValue,
      decimal: options.decimal ?? ".",
      motion: "step",
      ...(delay === undefined ? {} : { delay, stagger: EACH_DIGIT }),
    });
  };

  /** Writes the sum and the parts one after the other: first the sum, then those whose part has changed. */
  const rollAll = (): void => {
    const { total, amounts } = parts();
    roll({ element: total, value: options.total, previousValue: writtenTotal, delay: 0 });
    let changes = 0;
    ledger.amounts.forEach((value, i) => {
      const previousValue = written[i]!;
      const delay = value === previousValue ? 0 : AFTER_SUM + EACH_PERSON * changes++;
      roll({ element: amounts[i]!, value, previousValue, delay });
    });
  };

  /** Writes only the parts that have changed, all at once. */
  const rollChanged = (): void => {
    const { amounts } = parts();
    ledger.amounts.forEach((value, i) => {
      const previousValue = written[i]!;
      if (value !== previousValue) roll({ element: amounts[i]!, value, previousValue });
    });
  };

  /** Writes what one line says, and whether it can be moved. */
  const describeHandle = (handle: HTMLElement, i: number): void => {
    const before = ledger.before(i);
    const isOn = ledger.isIn(i) && before >= 0 && !options.isDisabled;
    handle.tabIndex = isOn ? 0 : -1;
    handle.toggleAttribute("inert", !isOn);
    if (before < 0) return;
    const { ids, amounts } = ledger;
    const [one, other] = [amounts[before]!, amounts[i]!];
    handle.setAttribute("aria-label", options.handleLabel(ids[before]!, ids[i]!));
    handle.setAttribute("aria-valuetext", options.handleText(ids[before]!, one, ids[i]!, other));
    handle.setAttribute("aria-valuemin", "0");
    handle.setAttribute("aria-valuemax", String(one + other));
    handle.setAttribute("aria-valuenow", String(one));
  };

  const texts = {
    /** Writes what a screen reader says about the lines and the people. */
    describe(): void {
      const { handles, people } = parts();
      handles.forEach((handle, i) => handle && describeHandle(handle, i));
      people.forEach((person, i) => person?.setAttribute("aria-pressed", String(ledger.isIn(i))));
    },

    /** Writes the amounts of now. `isHeld`: a finger or a key moves a line, so the digits must not wait. */
    write(isHeld = false): void {
      if (isHeld) rollChanged();
      else rollAll();
      written = [...ledger.amounts];
      writtenTotal = options.total;
      texts.describe();
    },

    /** Goes on with other people. `places` are their old places. */
    rearrange(places: readonly number[]): void {
      written = pick(written, places, 0);
    },

    /** Ends all rolls: the final numbers stand there at once. */
    destroy(): void {
      const { total, amounts } = parts();
      for (const text of [total, ...amounts]) if (text) stopNumberRoll(text);
    },
  };
  return texts;
}
