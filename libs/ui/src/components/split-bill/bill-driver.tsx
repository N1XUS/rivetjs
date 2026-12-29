import { decimalSign } from "@rivetjs/cdk/money";
import { attachSplitBill } from "@rivetjs/cdk/split-bill";
import type { SplitBillController, SplitBillOptions } from "@rivetjs/cdk/split-bill";
import { signal, untrack } from "@rivetjs/reactivity";

import type { SplitBillOwnProps } from "./bill-props.ts";
import type { BillValue } from "./bill-value.tsx";
import type { BillWords } from "./bill-words.ts";
import type { SplitBillState } from "./context.ts";

/** Connects the behavior of the cdk with the props of the app. */
export interface BillDriver {
  /** Attaches the behavior once, and gives it. Nothing without the element of the root. */
  attach: () => SplitBillController | undefined;
  /** What a component of the app gets. */
  state: SplitBillState;
  /** What a button did, for somebody who does not see it. */
  said: () => string;
  /** Shows a value that the app has changed. Tracked. */
  showValue: () => void;
  /** Takes over another total, currency, language or other people. Tracked. */
  followProps: () => void;
  /** Stops the behavior for good, when the bill goes away. */
  destroy: () => void;
}

/** Creates the driver. Nothing is attached before the first press or the first news of the app. */
export function createBillDriver(
  props: SplitBillOwnProps,
  root: () => HTMLElement | null | undefined,
  value: BillValue,
  texts: BillWords,
): BillDriver {
  const { shown } = value;
  const said = signal("");
  let controller: SplitBillController | undefined;
  let isGone = false;

  /** Attaches the behavior once, and gives it. */
  const attach = (): SplitBillController | undefined =>
    untrack(() => {
      const element = root();
      if (!element || controller) return element ? controller : undefined;
      // Rows of a resumed page are made with the first change of what they read. They have to be there before the digits in them are cut up.
      shown.set({ ...shown() });
      const options = createOptions(props, value, texts, () => said.set(untrack(() => texts.words("last"))));
      controller = attachSplitBill(element, options, value.first());
      return controller;
    });

  /** Says what everybody pays now, after a button. A line says its own value. */
  const sayParts = (): void => {
    const entries = Object.entries(controller?.value ?? {});
    said.set(
      untrack(() => {
        const parts = entries.map(([id, amount]) => ({
          name: texts.nameOf(id),
          amount: texts.money(amount),
        }));
        return texts.words("said")(parts);
      }),
    );
  };

  /** Shows the props of now, unless the bill is gone by then. */
  const refresh = (): void => {
    const bill = isGone ? undefined : attach();
    if (!bill) return;
    bill.refresh();
    shown.set(bill.value);
    sayParts();
  };

  /** What changes the texts and the amounts, as one text to compare. */
  const frameKey = (): string => [props.total, props.currency, texts.locale(), props.isDisabled].join();
  /** Who can take part, as one text to compare. */
  const peopleKey = (): string => JSON.stringify(props.people.map((person) => [person.id, person.name]));
  let lastFrame = untrack(frameKey);
  let lastPeople = untrack(peopleKey);

  const state: SplitBillState = {
    value: shown,
    amount: (id) => shown()[id] ?? 0,
    isIn: (id) => shown()[id] !== undefined,
    toggle(id) {
      const last = untrack(said);
      said.set("");
      attach()?.toggle(id);
      if (untrack(said) === "") sayParts();
      // The same words twice would not be said again.
      else if (untrack(said) === last) said.set(`${last}.`);
    },
    setAmount(id, amount) {
      attach()?.setAmount(id, amount);
      sayParts();
    },
    even() {
      attach()?.even();
      sayParts();
    },
  };

  const driver: BillDriver = {
    attach,
    said,
    state,
    showValue() {
      const next = value.given();
      const bill = next && attach();
      if (!bill) return;
      bill.show(next);
      shown.set(bill.value);
    },
    followProps() {
      const [frame, people] = [frameKey(), peopleKey()];
      // The rows of other people are in the page after this run.
      if (people !== lastPeople) queueMicrotask(refresh);
      else if (frame !== lastFrame) refresh();
      [lastFrame, lastPeople] = [frame, people];
    },
    destroy() {
      isGone = true;
      controller?.destroy();
    },
  };
  return driver;
}

/** Makes the options of the cdk. It reads them anew each time, so they are always those of now. */
function createOptions(
  props: SplitBillOwnProps,
  value: BillValue,
  { locale, money, nameOf, pairText, words }: BillWords,
  onRefuse: () => void,
): SplitBillOptions {
  const options: SplitBillOptions = {
    get people() {
      return untrack(() => props.people.map((person) => person.id));
    },
    get total() {
      return untrack(() => props.total);
    },
    get step() {
      return untrack(() => props.step);
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    get decimal() {
      return untrack(() => decimalSign(locale()));
    },
    format: (amount) => untrack(() => money(amount)),
    handleLabel: (before, after) => untrack(() => words("between")(nameOf(before), nameOf(after))),
    handleText: (before, beforeAmount, after, afterAmount) =>
      untrack(() => pairText({ before: nameOf(before), beforeAmount, after: nameOf(after), afterAmount })),
    onChange: value.store,
    onChangeEnd: (next) => props.onChangeEnd?.(next),
    onRefuse,
  };
  return options;
}
