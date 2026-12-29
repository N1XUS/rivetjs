import { useLocale } from "@rivetjs/cdk/i18n";
import { attachTransactionRow } from "@rivetjs/cdk/transaction-row";
import type { TransactionRowController } from "@rivetjs/cdk/transaction-row";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { readGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { RowContext } from "./context.ts";
import type { RowContextValue, TransactionRowState, TransactionRowStatus } from "./context.ts";
import { createOptions } from "./controller-options.ts";
import { TransactionRowHead } from "./head.tsx";
import type { TransactionRowLabels } from "./labels.ts";
import { TransactionRowReceipt } from "./receipt.tsx";
import { createWords } from "./words.ts";

const SLOTS = transactionRowVariants();

/** What an app passes to `TransactionRow` to show one payment and its receipt. */
export interface TransactionRowRootProps extends Omit<ElementProps<"li">, "title"> {
  /** Who got the money, or who sent it. */
  title: string;
  /** Says when, how and what for the payment was. */
  description?: string;
  /** In the smallest unit: `-1265` for €12.65 spent. */
  amount: number;
  /** ISO 4217 code of the currency for the amount. @default "USD" */
  currency?: string;
  /** Language that the amount is written in. @default the nearest I18nProvider */
  locale?: string;
  /** The amount as text, for a shape of your own. @default the currency with a sign */
  formatAmount?: (amount: number) => string;
  /** Address of a picture for the start of the row. */
  image?: string;
  /** Instead of a picture. Without both the first letter of the title stands there. */
  icon?: Content;
  /** Left out: a payment that is over and needs no word. */
  status?: TransactionRowStatus;
  /** It was just added to the list: it comes in from above. A row that the server rendered is simply there. */
  isNew?: boolean;
  /** Makes a link of the row. There is no receipt then. */
  href?: string;
  /** Whether the row opens. Read once at mount. @default there are children and no `href` */
  isExpandable?: boolean;
  /** Whether the receipt is open: a value, an accessor or a two-way Signal. */
  isOpen?: Given<boolean>;
  /** Whether it is open at first, when the component decides. @default false */
  defaultOpen?: boolean;
  /** Called when the receipt begins to open or to close. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<TransactionRowLabels>;
  /**
   * The receipt: `TransactionRow.Detail`, `TransactionRow.Actions`, anything else. Without it the row does not open.
   * A function draws the whole row: `TransactionRow.Head` and `TransactionRow.Receipt`.
   */
  children?: PartChildren<TransactionRowState>;
}

/** One payment of a list, which turns into its receipt. */
export const TransactionRowRoot = (props: TransactionRowRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "amount",
    "children",
    "class",
    "currency",
    "defaultOpen",
    "description",
    "formatAmount",
    "href",
    "icon",
    "image",
    "isExpandable",
    "isNew",
    "isOpen",
    "labels",
    "locale",
    "onKeyDown",
    "onOpenChange",
    "ref",
    "status",
    "style",
    "title",
  ]);
  const root = createRef<HTMLLIElement>();
  const isFirstOpen = untrack(() => readGiven(local.isOpen) ?? local.defaultOpen ?? false);
  const isOpen = signal(isFirstOpen);
  const firstStatus = signal(untrack(() => local.status));
  const arrival = signal(untrack(() => arrivalOf(local.isNew)));
  const words = createWords(local, useLocale().locale, firstStatus);

  let controller: TransactionRowController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const attach = (): TransactionRowController | undefined =>
    untrack(() => {
      const element = root();
      return element && (controller ??= attachTransactionRow(element, createOptions(local, isOpen)));
    });
  clientEffect(
    () => {
      const next = readGiven(local.isOpen);
      if (next !== undefined && next !== (controller?.isOpen ?? isFirstOpen)) attach()?.toggle(next);
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      if (untrack(arrival) === "there") return;
      attach()?.arrive();
      arrival.set("there");
    },
    { when: "interaction" },
  );
  onCleanup(() => controller?.destroy());

  const isDrawnByApp = untrack(() => typeof local.children === "function" && !isSlot(local.children));

  const context: RowContextValue = {
    ...words,
    isOpen,
    status: () => local.status,
    toggle: (next) => attach()?.toggle(next),
    title: () => local.title,
    defaultChildren: () => <TransactionRowHead />,
    attach,
    image: () => local.image,
    icon: () => local.icon,
    href: () => local.href,
    isExpandable: untrack(() => canOpen(local)),
    isFirstOpen,
  };
  return (
    <li
      data-slot="transaction-row"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-arriving={arrival() === "new" ? "" : undefined}
      data-income={local.amount > 0 ? "true" : undefined}
      data-open={isFirstOpen ? "" : undefined}
      data-status={local.status}
      data-transaction-row=""
      data-watched={needsMark(firstStatus()) ? "true" : undefined}
      style={{ "--transaction-row-scale": scaleOf(words.amount()), ...styleOf(local.style) }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <span class={SLOTS.surface()} data-transaction-surface="" />
      <Provider token={RowContext} value={context}>
        {isDrawnByApp ? (
          renderChildren(local.children, context)
        ) : (
          <>
            <TransactionRowHead />
            {context.isExpandable ? (
              <TransactionRowReceipt>{local.children as Content}</TransactionRowReceipt>
            ) : null}
          </>
        )}
      </Provider>
      <span class={SLOTS.hidden()} data-slot="transaction-row-status" role="status">
        {words.announcement()}
      </span>
    </li>
  );
};

/** How large an amount becomes in the receipt: a long one grows less, so that it fits. */
const scaleOf = (amount: string): string =>
  String(Math.max(1, Math.min(1.7, Math.round(1700 / amount.length) / 100)));

/** Whether it still has to come in. The page brings the answer of the server along, so it is a word and never left out. */
const arrivalOf = (isNew: boolean | undefined): "new" | "there" =>
  isNew && typeof document !== "undefined" ? "new" : "there";

/** Tells whether there is a receipt to open. A link leads somewhere else instead. */
const canOpen = (props: TransactionRowRootProps): boolean =>
  props.isExpandable ?? (props.children !== undefined && props.href === undefined);

/** A payment that was over when the page came needs no mark at its picture. */
const needsMark = (status: TransactionRowStatus | undefined): boolean =>
  status !== undefined && status !== "settled";
