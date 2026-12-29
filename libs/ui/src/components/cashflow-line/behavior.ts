import { attachCashflowLine, dateOf } from "@rivetjs/cdk/cashflow-line";
import type { CashflowLineController, CashflowLineOptions, CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { viewOf } from "./context.ts";
import type { CashflowReading } from "./context.ts";
import type { CashflowMonth } from "./month.ts";
import type { OwnProps } from "./root-props.ts";
import type { CashflowWords } from "./words.ts";

/** What the root holds and the cdk reads or writes. */
interface BehaviorSource {
  /** The element of the root, once it is there. */
  root: () => HTMLElement | undefined;
  /** The month the app gives. */
  month: CashflowMonth;
  /** Writes amounts and days in the language of the app. */
  words: CashflowWords;
  /** How the month comes out, for the parts to read. */
  plan: Signal<CashflowPlan>;
  /** The dates of the bills once the cdk has them, by id. */
  moved: Signal<Readonly<Record<string, string>>>;
  /** What the bubble speaks about, `null` without a bubble. */
  reading: Signal<CashflowReading | null>;
  /** The last thing the bubble spoke about, for its way out. */
  last: Signal<CashflowReading>;
}

/** The cdk on the root. It is attached by the first press, key or change. */
export interface CashflowBehavior {
  /** Attaches it, unless that has been done or there is nothing to drag. */
  attach: () => CashflowLineController | undefined;
  /** Hands on what the app has changed. */
  update: () => void;
  /** Lets go of the root, if it was ever attached. */
  destroy: () => void;
}

/** Joins the cdk with the props of the app and the signals the parts read. */
export function createBehavior(props: OwnProps, source: BehaviorSource): CashflowBehavior {
  const { root, month, words, plan, moved, reading, last } = source;
  let line: CashflowLineController | undefined;
  let isGone = false;

  /** Writes a month that came out differently for the parts and the app. */
  const show = (next: CashflowPlan, days: Readonly<Record<string, number>> = {}): void => {
    plan.set(next);
    moved.set(Object.fromEntries(Object.entries(days).map(([id, day]) => [id, dateOf(day)])));
    untrack(() => props.onPlanChange?.(viewOf(next)));
  };
  const options: CashflowLineOptions = {
    get first() {
      return untrack(month.first);
    },
    get count() {
      return untrack(month.count);
    },
    get today() {
      return untrack(month.today);
    },
    get balance() {
      return untrack(() => props.balance);
    },
    get daily() {
      return untrack(() => props.daily);
    },
    get items() {
      return untrack(month.moves);
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    format: (amount) => untrack(() => words.money(amount)),
    formatDay: (day) => untrack(() => words.dayText(day)),
    describe: (id, day, next) => untrack(() => words.describeItem(id, day, next)),
    onPlan: (next) => show(next, line?.days),
    onRead(next) {
      const at = next && { date: dateOf(next.day), id: next.id };
      reading.set(at);
      if (at) last.set(at);
    },
    onMove: (id, day) => props.onMove?.(id, dateOf(day)),
  };
  /** Attaches the cdk, unless that has been done. */
  const attach = (): CashflowLineController | undefined =>
    untrack(() => {
      const element = root();
      if (!element || line) return element && line;
      // Without a field there is nothing to drag, only words.
      if (!element.querySelector("[data-cashflow-field]")) return undefined;
      // Bills of a resumed page are made with the first change of what they read. They have to be there before they are placed.
      moved.set({ ...moved() });
      return (line ??= attachCashflowLine(element, options));
    });
  /** Everything a picture is made from, to see whether it has changed. */
  const inputs = (): string =>
    [
      props.start,
      month.count(),
      props.today,
      props.balance,
      props.daily,
      props.currency,
      words.locale(),
      ...month.moves().map(({ id, amount, day }) => `${id} ${amount} ${day}`),
    ].join();
  let shown = untrack(inputs);
  /** Has the cdk look at the new data, or works out the words alone. */
  const refresh = (): void => {
    if (isGone) return;
    const controller = attach();
    if (controller) controller.refresh();
    else show(untrack(month.plan));
  };

  const behavior: CashflowBehavior = {
    attach,
    update() {
      const next = inputs();
      // Before the first change: a controller that begins after it has nothing to go from.
      attach();
      // The bills and the drawing of other data are in the page after this run.
      if (shown !== next) queueMicrotask(refresh);
      shown = next;
    },
    destroy() {
      isGone = true;
      line?.destroy();
    },
  };
  return behavior;
}
