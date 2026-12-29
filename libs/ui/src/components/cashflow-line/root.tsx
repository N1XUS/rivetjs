import { dayOf, FIELD } from "@rivetjs/cdk/cashflow-line";
import type { CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { createBehavior } from "./behavior.ts";
import { CashflowContext, viewOf } from "./context.ts";
import type { CashflowContextValue, CashflowLineState, CashflowReading } from "./context.ts";
import { CashflowLineField } from "./field.tsx";
import { createFirstPicture } from "./first-picture.ts";
import { CashflowLineHead } from "./head.tsx";
import { createMonth } from "./month.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { CashflowLineRootProps } from "./root-props.ts";
import { createWords } from "./words.ts";

const SLOTS = cashflowLineVariants();

/** Does the money last until payday? Bills stand on the line of a month and are dragged to another day. */
export const CashflowLineRoot = (props: CashflowLineRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const nearestLocale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const month = createMonth(local);
  const words = createWords(local, month, nearestLocale);

  const start = untrack(month.plan);
  const plan = signal<CashflowPlan>(start);
  /** Where the bills are. Until one has moved: where the app has them. */
  const moved = signal<Readonly<Record<string, string>>>({});
  const reading = signal<CashflowReading | null>(null);
  const last = signal<CashflowReading>({ date: untrack(() => local.today) });

  const { attach, destroy, update } = createBehavior(local, {
    root,
    month,
    words,
    plan,
    moved,
    reading,
    last,
  });
  clientEffect(() => update(), { when: "interaction" });
  onCleanup(destroy);

  /** The date of every item: moved by somebody, or as the app has it. */
  const dates = (): Readonly<Record<string, string>> =>
    Object.fromEntries(local.items.map(({ id, date }) => [id, moved()[id] ?? date.slice(0, 10)]));
  const state: CashflowLineState = {
    plan: () => viewOf(plan()),
    dates,
    headline: () => words.headline(plan()),
    lowest: () => words.lowest(plan()),
  };
  const context: CashflowContextValue = {
    state,
    month,
    words,
    first: createFirstPicture({ month, words, start, plan }),
    all: () => local.items,
    balanceOn: (date) => plan().balances[dayOf(date) - month.first()] ?? 0,
    dateOfItem: (id) => moved()[id],
    reading,
    last,
    isDisabled: () => local.isDisabled,
    attach,
  };
  return (
    <div
      data-slot="cashflow-line"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-cashflow-line=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-out={plan().outOn === undefined ? undefined : "true"}
      style={{
        "--cashflow-line-lane": String(FIELD.lane),
        "--cashflow-line-step": String(FIELD.level),
        ...styleOf(local.style),
      }}
    >
      <Provider token={CashflowContext} value={context}>
        {local.children ?? (
          <>
            <CashflowLineHead />
            <CashflowLineField />
          </>
        )}
      </Provider>
    </div>
  );
};
