import { tick } from "../gestures/index.tsx";
import { cleanAmount, currencyDigits, currencySymbol, decimalSign, readAmount } from "../money/index.tsx";
import { stopNumberRoll } from "../text-transition/index.tsx";
import { writeText } from "../text-transition/stage.ts";
import { convertFrom, plainAmount, typedAmount, writeAmount } from "./amounts.ts";
import { turnCoin, turnToSymbol } from "./coin.ts";
import { createCrossing } from "./crossing.ts";
import { changeLetters, stopLetters } from "./letters.ts";
import { createParts } from "./parts.ts";
import type { CurrencyParts } from "./parts.ts";
import { createRateRow } from "./rate-row.ts";
import { readSides } from "./sides.ts";
import type { Side, SidePair } from "./sides.ts";
import type { CurrencySwapController, CurrencySwapOptions, CurrencySwapValue } from "./types.ts";

/** After the sides have started: the rate and the line. */
const RATE_AFTER_SWAP = 260;
/** After a new currency: the amounts, then the rate. */
const AMOUNT_AFTER_PICK = 110;
const NEXT_AMOUNT = 65;
const RATE_AFTER_PICK = 260;
const RATE_AFTER_REFRESH = 150;
const MAX_LENGTH = 9;

const controllers = new WeakMap<HTMLElement, CurrencySwapController>();

/** An amount in two currencies that can change places. Its parts are listed in CLAUDE.md. */
export function attachCurrencySwap(root: HTMLElement, options: CurrencySwapOptions): CurrencySwapController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const { row } = parts;
  const sides = readSides(row, options);
  const crossing = createCrossing(row, sides);
  const rateRow = createRateRow(parts, sides, options);
  let turns = Number(root.style.getPropertyValue("--currency-swap-turns")) || 0;
  /** The side whose amount was given. The other one follows from it. */
  let base = sides.first;

  /** What is paid and received now. */
  const currentValue = (): CurrencySwapValue => ({
    from: sides.paying.currency,
    to: sides.receiving.currency,
    amount: sides.paying.amount,
  });
  /** Gives a tick in the hand, unless the app wants none. */
  const buzz = (duration: number): void => {
    if (!options.isSilent) tick(duration);
  };

  /* Showing and telling ---------------------------------------------------------------------------- */

  /** Works out the other amount and shows both. */
  function updateAmounts(): void {
    convertFrom(base, sides, options);
    writeAmount(sides.first, options);
    writeAmount(sides.second, options);
  }

  /** Tells the app what people see now. */
  function reportView(): void {
    const isTurned = sides.paying !== sides.all[0];
    options.onView?.({ value: currentValue(), received: sides.receiving.amount, isTurned });
  }

  /** Tells the app what a person has changed. */
  function reportChange(): void {
    reportView();
    options.onChange?.(currentValue(), sides.receiving.amount);
  }

  /* Changing --------------------------------------------------------------------------------------- */

  /** Lets both sides change places. Pressed again half way, they turn around where they are. */
  function turnAround(): void {
    crossing.prepare();
    sides.isTurned = !sides.isTurned;
    buzz(10);
    root.style.setProperty("--currency-swap-turns", String(++turns));
    updateAmounts();
    writeRoles(parts, sides, options);
    crossing.start();
    rateRow.show(RATE_AFTER_SWAP, true);
  }

  /** Puts another currency on a side: its coin turns over and its letters change. */
  function changeCurrency(side: Side, currency: string): void {
    const { code, coin, element } = side;
    side.currency = currency;
    element.dataset.currencySide = currency;
    if (coin?.dataset.currencyFace !== undefined)
      turnCoin(coin, () => options.onFace?.(element, side.currency));
    else if (coin) turnToSymbol(coin, currencySymbol({ currency, locale: options.locale }));
    if (code) changeLetters(code, currency);
  }

  /** Reads what somebody has typed on a side, and lets the other side follow. */
  function readField(side: Side, field: HTMLInputElement): void {
    const { locale, maxLength = MAX_LENGTH } = options;
    const text = cleanAmount(field.value, { digits: currencyDigits(side.currency), maxLength, locale });
    const typed = text.replace(".", decimalSign(locale));
    if (field.value !== typed) field.value = typed;
    side.amount = readAmount(text, side.currency);
    base = side;
    updateAmounts();
    reportChange();
  }

  /* Controller ------------------------------------------------------------------------------------- */

  const controller: CurrencySwapController = {
    get value() {
      return currentValue();
    },
    get received() {
      return sides.receiving.amount;
    },
    press(event) {
      const target = event.target as Element;
      if (options.isDisabled) return;
      if (target.closest("[data-currency-turn]")) return controller.swap();
      const pick = target.closest<HTMLElement>("[data-currency-pick]");
      if (pick?.dataset.currencyPick) controller.pick(pick.dataset.currencyPick);
    },
    edit(event) {
      const side = sides.all.find(({ field }) => field === event.target);
      if (!side?.field || options.isDisabled) return;
      const { field, text } = side;
      if (event.type === "input") return readField(side, field);
      if (event.type.startsWith("focus")) {
        if (text) stopNumberRoll(text);
        return field.select();
      }
      field.value = typedAmount(side, options);
      if (text) writeText(text, plainAmount(side, options));
    },
    swap() {
      if (options.isDisabled) return;
      turnAround();
      reportChange();
    },
    pick(currency, role = "get") {
      const { paying, receiving } = sides;
      const [side, other] = role === "get" ? [receiving, paying] : [paying, receiving];
      if (options.isDisabled || currency === side.currency) return;
      if (currency === other.currency) return controller.swap();
      buzz(8);
      base = other;
      changeCurrency(side, currency);
      convertFrom(base, sides, options);
      writeAmount(side, options, AMOUNT_AFTER_PICK);
      writeRoles(parts, sides, options);
      rateRow.show(RATE_AFTER_PICK, true);
      reportChange();
    },
    setAmount(amount, role = "pay") {
      if (options.isDisabled) return;
      base = role === "pay" ? sides.paying : sides.receiving;
      base.amount = Math.max(0, Math.round(amount) || 0);
      updateAmounts();
      // Nobody typed this: a field that has the focus shows it too.
      for (const side of sides.all) if (side.field) side.field.value = typedAmount(side, options);
      reportChange();
    },
    show(value) {
      const { amount, from, to } = currentValue();
      if (value.from === from && value.to === to && value.amount === amount) return;
      if (value.from === to && value.to === from) turnAround();

      const { paying, receiving } = sides;
      const isNewPair = paying.currency !== value.from || receiving.currency !== value.to;
      if (paying.currency !== value.from) changeCurrency(paying, value.from);
      if (receiving.currency !== value.to) changeCurrency(receiving, value.to);
      if (paying.amount !== value.amount) {
        paying.amount = value.amount;
        base = paying;
      }
      convertFrom(base, sides, options);
      const delay = isNewPair ? AMOUNT_AFTER_PICK : 0;
      writeAmount(paying, options, delay);
      writeAmount(receiving, options, delay + NEXT_AMOUNT);
      writeRoles(parts, sides, options);
      if (isNewPair) rateRow.show(RATE_AFTER_PICK, true);
      reportView();
    },
    refresh() {
      updateAmounts();
      reportView();
      // One that is on its way reads the rate when it comes.
      if (!rateRow.isWaiting()) rateRow.show(RATE_AFTER_REFRESH, false);
    },
    destroy() {
      crossing.destroy();
      rateRow.destroy();
      for (const { code, text } of sides.all) {
        if (text) stopNumberRoll(text);
        if (code) stopLetters(code);
      }
      controllers.delete(root);
    },
  };

  if (options.value) {
    base.amount = options.value.amount;
    convertFrom(base, sides, options);
  }
  controllers.set(root, controller);
  return controller;
}

/** Writes who is paid and who is received: on the sides, in the names of the fields and on the picks. */
function writeRoles({ picks }: CurrencyParts, sides: SidePair, options: CurrencySwapOptions): void {
  for (const side of sides.all) {
    const role = side === sides.paying ? "pay" : "get";
    side.element.dataset.role = role;
    const label = options.fieldLabel?.(side.currency, role);
    if (label) side.field?.setAttribute("aria-label", label);
  }
  for (const pick of picks)
    pick.setAttribute("aria-pressed", String(pick.dataset.currencyPick === sides.receiving.currency));
}
