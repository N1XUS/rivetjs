// TransactionRow: a payment in a list, and its receipt. Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachTransactionRow` of `@rivetjs/cdk/transaction-row`; both resting faces and the state of the payment are CSS.
import { useLocale } from "@rivetjs/cdk/i18n";
import { formatMoney } from "@rivetjs/cdk/money";
import { attachTransactionRow } from "@rivetjs/cdk/transaction-row";
import type { TransactionRowController } from "@rivetjs/cdk/transaction-row";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, X } from "lucide";

import { transactionRowVariants } from "../../../styles/src/components/transaction-row/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = transactionRowVariants();

type TransactionRowStatus = "pending" | "settled" | "failed";

interface TransactionRowLabels {
  /** Stands in place of the description, and is read out, while the payment is on its way. */
  pending: string;
  /** Read out when it went through. The description comes back. */
  settled: string;
  /** Stands in place of the description, and is read out, when it did not. */
  failed: string;
}

const LABELS: TransactionRowLabels = { pending: "Paying", settled: "Paid", failed: "Declined" };

interface TransactionRowRootProps extends Omit<JSX.IntrinsicElements["li"], "class" | "children" | "ref" | "title"> {
  /** Who got the money, or who sent it. */
  title: string;
  /** When, how, what for. */
  description?: string;
  /** In the smallest unit: `-1265` for €12.65 spent. */
  amount: number;
  /** ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of the amount. @default the nearest I18nProvider */
  locale?: string;
  /** Address of a picture. */
  image?: string;
  /** Instead of a picture. Without both the first letter of the title stands there. */
  icon?: Content;
  /** Left out: a payment that is over and needs no word. */
  status?: TransactionRowStatus;
  /** It was just added to the list: it comes in from above. A row that the server rendered is simply there. */
  isNew?: boolean;
  /** Whether the receipt is open. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  labels?: Partial<TransactionRowLabels>;
  /** The receipt: `TransactionRow.Detail`, `TransactionRow.Actions`, anything else. Without it the row does not open. */
  children?: Content;
  class?: string;
}

const TransactionRowRoot = (props: TransactionRowRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "amount",
    "children",
    "class",
    "currency",
    "defaultOpen",
    "description",
    "icon",
    "image",
    "isNew",
    "isOpen",
    "labels",
    "locale",
    "onOpenChange",
    "status",
    "title",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLLIElement>();
  const words = (status: TransactionRowStatus): string => local.labels?.[status] ?? LABELS[status];
  const money = (): string => formatMoney(local.amount, { currency: local.currency ?? "USD", locale: local.locale ?? near, signDisplay: "exceptZero" });
  const given = (): boolean | undefined => (typeof local.isOpen === "function" ? local.isOpen() : local.isOpen);
  const firstOpen = untrack(() => given() ?? local.defaultOpen ?? false);
  const firstStatus = signal(untrack(() => local.status));
  // Whether it still has to come in. The page brings the answer of the server along.
  const start = untrack(() => local.isNew) && typeof document !== "undefined" ? "new" : "there";
  const arrival = signal<"new" | "there">(start);

  let row: TransactionRowController | undefined;
  const attach = (): TransactionRowController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (row ??= attachTransactionRow(element, {
        onOpenChange(isOpen) {
          untrack(() => {
            const held = local.isOpen;
            if (typeof held === "function" && "set" in held) held.set(isOpen);
          });
          local.onOpenChange?.(isOpen);
        },
      }));
    });
  clientEffect(
    () => {
      const next = given();
      if (next !== undefined && next !== (row?.isOpen ?? firstOpen)) attach()?.toggle(next);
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
  onCleanup(() => row?.destroy());

  const line = (): string => {
    const status = local.status;
    return status === "pending" || status === "failed" ? words(status) : (local.description ?? "");
  };
  const said = (): string => {
    const status = local.status;
    return status === undefined || status === firstStatus() ? "" : `${local.title}, ${money()}: ${words(status)}`;
  };
  const hasReceipt = untrack(() => local.children !== undefined);
  const face = (): JSX.Element => (
    <>
      <span aria-hidden="true" class={SLOTS.thumb()} data-slot="transaction-row-thumb" data-transaction-thumb="">
        <span class={SLOTS.picture()}>
          {local.image ? <img alt="" class={SLOTS.image()} draggable={false} src={local.image} /> : (local.icon ?? local.title.slice(0, 1))}
        </span>
        <svg class={SLOTS.ring()} viewBox="0 0 58 58">
          <rect height="54" rx="17" width="54" x="2" y="2" />
        </svg>
        <span class={SLOTS.badge()} data-badge="settled">
          <Icon icon={Check} />
        </span>
        <span class={SLOTS.badge()} data-badge="failed">
          <Icon icon={X} />
        </span>
      </span>
      <span class={SLOTS.name()} data-slot="transaction-row-name" data-transaction-name="">
        <span class={SLOTS.title()}>{local.title}</span>
        <TextSwapRoot class={SLOTS.description()}>{line()}</TextSwapRoot>
      </span>
      <span class={SLOTS.amount()} data-slot="transaction-row-amount" data-transaction-amount="">
        {money()}
      </span>
    </>
  );
  return (
    <li
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-arriving={arrival() === "new" ? "" : undefined}
      data-income={local.amount > 0 ? "true" : undefined}
      data-open={firstOpen ? "" : undefined}
      data-slot="transaction-row"
      data-status={local.status}
      data-transaction-row=""
      // A payment that was over when the page came needs no mark.
      data-watched={firstStatus() !== undefined && firstStatus() !== "settled" ? "true" : undefined}
      style={{ "--transaction-row-scale": String(Math.max(1, Math.min(1.7, Math.round(1700 / money().length) / 100))) }}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <span class={SLOTS.surface()} data-transaction-surface="" />
      {hasReceipt ? (
        <button
          type="button"
          aria-expanded={firstOpen ? "true" : "false"}
          class={SLOTS.head()}
          data-slot="transaction-row-head"
          data-transaction-head=""
          onClick={(event) => attach()?.press(event)}
        >
          {face()}
        </button>
      ) : (
        <div class={SLOTS.head()} data-slot="transaction-row-head">
          {face()}
        </div>
      )}
      {hasReceipt ? (
        <div aria-label={local.title} class={SLOTS.more()} data-slot="transaction-row-more" data-transaction-more="" role="group">
          {local.children}
        </div>
      ) : null}
      <span class={SLOTS.hidden()} data-slot="transaction-row-status" role="status">
        {said()}
      </span>
    </li>
  );
};

interface TransactionRowListProps extends Omit<JSX.IntrinsicElements["ul"], "class" | "children"> {
  /** More than one receipt may be open. @default false */
  isMultiple?: boolean;
  children?: Content;
  class?: string;
}

const TransactionRowList = (props: TransactionRowListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isMultiple"]);
  return (
    <ul
      // Without bullets Safari does not call it a list.
      role="list"
      {...rest}
      class={composeSlotClassName(SLOTS.list, local.class)}
      data-multiple={local.isMultiple ? "" : undefined}
      data-slot="transaction-row-list"
      data-transaction-list=""
    >
      {local.children}
    </ul>
  );
};

interface TransactionRowDetailProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** What it is: an article, a card, a date. */
  label: Content;
  /** Its price, its name, its day. */
  children?: Content;
  class?: string;
}

const TransactionRowDetail = (props: TransactionRowDetailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "label"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.detail, local.class)} data-slot="transaction-row-detail">
      <span class={SLOTS.label()}>{local.label}</span>
      <span class={SLOTS.value()}>{local.children}</span>
    </div>
  );
};

interface TransactionRowActionsProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  children?: Content;
  class?: string;
}

const TransactionRowActions = (props: TransactionRowActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.actions, local.class)} data-slot="transaction-row-actions">
      {local.children}
    </div>
  );
};

export { TransactionRowActions, TransactionRowDetail, TransactionRowList, TransactionRowRoot };
export type {
  TransactionRowActionsProps,
  TransactionRowDetailProps,
  TransactionRowLabels,
  TransactionRowListProps,
  TransactionRowRootProps,
  TransactionRowStatus,
};
