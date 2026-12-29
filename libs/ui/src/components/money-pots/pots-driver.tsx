import { decimalSign } from "@rivetjs/cdk/money";
import { attachMoneyPots } from "@rivetjs/cdk/money-pots";
import type { MoneyPotsController, MoneyPotsOptions, MoneyPotsState } from "@rivetjs/cdk/money-pots";
import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { MoneyPotsOwnProps } from "./pots-props.ts";
import type { PotsWords } from "./pots-words.ts";

/** Connects the behavior of the cdk with the props of the app. */
export interface PotsDriver {
  /** Attaches the behavior once, and gives it. Nothing without the element of the root. */
  attach: () => MoneyPotsController | undefined;
  /** What the pots show right now. */
  shown: () => MoneyPotsState;
  /** What happened last, in words; empty at the start. */
  said: () => string;
  /** Takes over other pots, amounts, or another language. Tracked. */
  followProps: () => void;
  /** Stops the behavior for good, when the pots go away. */
  destroy: () => void;
}

/** Creates the driver. Nothing is attached before the first press or the first news of the app. */
export function createPotsDriver(
  props: MoneyPotsOwnProps,
  root: () => HTMLElement | null | undefined,
  texts: PotsWords,
  size: () => number,
): PotsDriver {
  /** A resumed page has the state of the server here. */
  const shown = signal<MoneyPotsState>({
    amounts: untrack(() => Object.fromEntries(props.pots.map((pot) => [pot.id, pot.amount]))),
    held: undefined,
    waiting: [],
  });
  const said = signal("");
  let controller: MoneyPotsController | undefined;
  let isGone = false;

  /** Attaches the behavior once, and gives it. */
  const attach = (): MoneyPotsController | undefined =>
    untrack(() => {
      const element = root();
      if (!element || controller) return element ? controller : undefined;
      // Rows of a resumed page are made with the first change of what they read. They have to be there before the digits in them are cut up.
      shown.set({ ...shown() });
      controller = attachMoneyPots(element, createOptions(props, texts, size, { shown, said }));
      return controller;
    });

  /** Shows the props of now, unless the pots are gone by then. */
  const refresh = (): void => {
    if (!isGone) attach()?.refresh();
  };

  /** What changes the texts and the amounts, as one text to compare. */
  const frameKey = (): string => {
    const pots = props.pots.map((pot) => `${pot.id} ${pot.name} ${pot.amount} ${pot.goal}`);
    return [props.currency, texts.locale(), ...pots].join();
  };
  /** Which pots there are, as one text to compare. */
  const groupKey = (): string => JSON.stringify(props.pots.map((pot) => pot.id));
  let lastFrame = untrack(frameKey);
  let lastGroup = untrack(groupKey);

  const driver: PotsDriver = {
    attach,
    shown,
    said,
    followProps() {
      const [frame, group] = [frameKey(), groupKey()];
      // The elements of other pots are in the page after this run.
      if (group !== lastGroup) queueMicrotask(refresh);
      else if (frame !== lastFrame) refresh();
      [lastFrame, lastGroup] = [frame, group];
    },
    destroy() {
      isGone = true;
      controller?.destroy();
    },
  };
  return driver;
}

/** Where the news of the cdk are written. */
interface News {
  /** What the pots show right now. */
  shown: Signal<MoneyPotsState>;
  /** What happened last, in words. */
  said: Signal<string>;
}

/** Makes the options of the cdk. It reads them anew each time, so they are always those of now. */
function createOptions(
  props: MoneyPotsOwnProps,
  { describe, eventText, locale, money }: PotsWords,
  size: () => number,
  { shown, said }: News,
): MoneyPotsOptions {
  const options: MoneyPotsOptions = {
    get pots() {
      return untrack(() => props.pots);
    },
    get drop() {
      return untrack(size);
    },
    get decimal() {
      return untrack(() => decimalSign(locale()));
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    format: (amount) => untrack(() => money(amount)),
    describe: (id, amount) =>
      untrack(() => {
        const pot = props.pots.find((one) => one.id === id);
        return pot ? describe(pot, amount) : "";
      }),
    onMove: (from, to, amount) => props.onMove?.(from, to, amount),
    onEvent(event) {
      const [text, last] = untrack(() => [eventText(event), said()]);
      // The same words twice would not be said again.
      said.set(text && text === last ? `${text}.` : text);
      props.onEvent?.(event);
    },
    onState: (next) => shown.set(next),
  };
  return options;
}
