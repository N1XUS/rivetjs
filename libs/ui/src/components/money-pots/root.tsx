import { useLocale } from "@rivetjs/cdk/i18n";
import { potLevel } from "@rivetjs/cdk/money-pots";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { chartColors } from "../../utils/chart-colors.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { MoneyPotsContext } from "./context.ts";
import type { MoneyPotsContextValue } from "./context.ts";
import { createDropSize } from "./drop-size.tsx";
import { MoneyPotsDrops } from "./drops.tsx";
import { MoneyPotsHint } from "./hint.tsx";
import { createPotsDriver } from "./pots-driver.tsx";
import type { MoneyPotsOwnProps } from "./pots-props.ts";
import { createPotsWords } from "./pots-words.ts";
import { MoneyPotsPots } from "./pots.tsx";

const SLOTS = moneyPotsVariants();

/** What an app passes to `MoneyPots`: the pots, the size of a drop, and what it hears. */
export interface MoneyPotsRootProps extends ElementProps<"div">, MoneyPotsOwnProps {
  /** The parts, in your order, with anything of yours between them. @default Hint, Pots, and Drops when there is something to choose */
  children?: Content;
}

/** Savings as glasses: a drop of money is pulled out of one and falls into another. */
export const MoneyPotsRoot = (props: MoneyPotsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "amount",
    "amounts",
    "children",
    "class",
    "currency",
    "defaultAmount",
    "formatAmount",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "onAmountChange",
    "onEvent",
    "onKeyDown",
    "onMove",
    "pots",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const texts = createPotsWords(local, useLocale().locale);
  const { sizes, size, setSize } = createDropSize(local);
  const { attach, shown, said, followProps, destroy } = createPotsDriver(local, root, texts, size);
  clientEffect(followProps, { when: "interaction" });
  onCleanup(destroy);

  /** Adds up all the money the app has put into the pots. */
  const total = (): number => local.pots.reduce((sum, pot) => sum + pot.amount, 0);
  /** Finds what is in a pot. One that has just come is not in the state yet. */
  const amountOf = (id: string): number =>
    shown().amounts[id] ?? local.pots.find((pot) => pot.id === id)?.amount ?? 0;

  const context: MoneyPotsContextValue = {
    amount: amountOf,
    held: () => shown().held ?? null,
    message: said,
    choose: (id) => attach()?.choose(id),
    move: (from, to, amount) => attach()?.move(from, to, amount) ?? Promise.resolve(false),
    attach,
    words: texts.words,
    money: texts.money,
    pots: () => local.pots,
    colorOf: chartColors(() => untrack(() => local.pots)),
    describe: (pot) => texts.describe(pot, amountOf(pot.id)),
    levelOf: (pot) => `${(potLevel(amountOf(pot.id), pot.goal ?? total()) * 100).toFixed(2)}%`,
    total,
    isWaiting: (id) => shown().waiting.includes(id),
    sizes,
    size,
    setSize,
    isDisabled: () => Boolean(local.isDisabled),
  };
  return (
    <div
      data-slot="money-pots"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-money-pots=""
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <Provider token={MoneyPotsContext} value={context}>
        {local.children ?? (
          <>
            <MoneyPotsHint />
            <MoneyPotsPots />
            {sizes().length > 1 && <MoneyPotsDrops />}
          </>
        )}
      </Provider>
      <span aria-hidden="true" class={SLOTS.drop()} data-pots-drop="">
        <span class={SLOTS.body()} data-pots-drop-body="">
          <span class={SLOTS.carried()} data-pots-drop-amount="" />
        </span>
      </span>
      <span class={SLOTS.hidden()} data-slot="money-pots-status" role="status">
        {said()}
      </span>
    </div>
  );
};
