// AmountInput: an amount on a keypad, checked against a balance and sent. Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachAmountInput` of `@rivetjs/cdk/amount-input`; this file is markup, words and who holds the value.
// - Amounts are whole numbers of the smallest unit (cents). The component sends nothing itself: `onSend` does.
// - Under the number is a real text field: name, paste, keys and forms come from the browser. With the keypad it asks a phone for no
//   keyboard of its own.
// - After the first press the cdk writes the number, the field and the state of the buttons; the server renders them from the first value.
import { attachAmountInput } from "@rivetjs/cdk/amount-input";
import type { AmountInputController, AmountInputState } from "@rivetjs/cdk/amount-input";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { amountText, currencyDigits, decimalSign, formatMoney, formatTyped, readAmount } from "@rivetjs/cdk/money";
import { batch, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";

import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { Check, Delete } from "lucide";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = amountInputVariants();

interface AmountInputLabels {
  /** Name of the field. */
  amount: string;
  /** On the button. `amount` is formatted, and empty as long as there is nothing to send. */
  send: (amount: string) => string;
  /** On the button after it failed. */
  retry: string;
  /** Said to a screen reader while the promise is open. */
  sending: string;
  sent: string;
  /** Closes the result. */
  done: string;
  balance: string;
  /** What a press on the balance does, for a screen reader. */
  useAll: string;
  /** More than there is. `amount` is what is missing. */
  over: (amount: string) => string;
  /** Under the amount after `onSend` failed. */
  error: string | ((error: unknown) => string);
  deleteKey: string;
  decimalKey: string;
}

const LABELS: AmountInputLabels = {
  amount: "Amount",
  send: (amount) => (amount ? `Send ${amount}` : "Send"),
  retry: "Try again",
  sending: "Sending",
  sent: "Sent",
  done: "Done",
  balance: "Balance",
  useAll: "Use all of it",
  over: (amount) => `${amount} more than you have`,
  error: "It did not go through",
  deleteKey: "Delete",
  decimalKey: "Decimal point",
};

interface AmountInputRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** The amount in the smallest unit (`1250` for €12.50), an accessor or a two-way Signal. */
  value?: number | Signal<number> | (() => number);
  /** @default 0 */
  defaultValue?: number;
  /** With every key, in the smallest unit. */
  onChange?: (amount: number) => void;
  /** ISO 4217 code. It decides how many decimals there are. @default "USD" */
  currency?: string;
  /** Language of the number. @default the nearest I18nProvider */
  locale?: string;
  /** What there is to send, in the smallest unit. It stands under the amount, a press takes all of it, and more cannot be sent. */
  balance?: number;
  /** Sends the amount. The button waits for the promise; when it is rejected the amount stays. Without it there is no button. */
  onSend?: (amount: number) => unknown;
  /** `"idle"`, `"sending"`, `"sent"`. After a failure `"idle"` again, with the error. */
  onStateChange?: (state: AmountInputState, error?: unknown) => void;
  /** Milliseconds until the result closes by itself; `0` leaves it open. It never closes by itself with reduced motion. @default 4200 */
  closeAfter?: number;
  /** Without it people type with the keyboard of the device. @default true */
  showKeypad?: boolean;
  /** Digits before the decimal sign. @default 7 */
  maxLength?: number;
  /** Name in a form. The form gets what was typed, `12.50` or `12,50`. */
  name?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<AmountInputLabels>;
  /** Above the amount: who gets it. */
  children?: Content;
  class?: string;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

const AmountInputRoot = (props: AmountInputRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "balance",
    "children",
    "class",
    "closeAfter",
    "currency",
    "defaultValue",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "maxLength",
    "name",
    "onChange",
    "onSend",
    "onStateChange",
    "showKeypad",
    "value",
  ]);
  const near = useLocale().locale;
  const noteId = resumedId();
  const root = createRef<HTMLDivElement>();
  const money = () => ({ currency: local.currency ?? "USD", locale: local.locale ?? near });
  const own = signal(untrack(() => local.defaultValue ?? 0));
  const value = (): number => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** What was typed last: `"12."` is the same amount as `"12"`. */
  const keys = signal("");
  const typed = (): string => (readAmount(keys(), money().currency) === value() ? keys() : amountText(value(), money().currency));
  const state = signal<AmountInputState>("idle");
  const failure = signal("");
  /** Sent from here and not booked by the app yet. */
  const spent = signal<{ balance: number; amount: number } | null>(null);
  const balance = (): number | undefined => {
    const booked = spent();
    return booked && booked.balance === local.balance ? booked.balance - booked.amount : local.balance;
  };
  const words = <K extends keyof AmountInputLabels>(key: K): AmountInputLabels[K] => local.labels?.[key] ?? LABELS[key];
  const isOver = (): boolean => balance() !== undefined && value() > balance()!;
  const over = (): string => words("over")(formatMoney(value() - balance()!, money()));
  const sendLabel = (): string => {
    if (failure()) return words("retry");
    return words("send")(value() && !isOver() ? formatMoney(value(), { ...money(), trimZeros: !typed().includes(".") }) : "");
  };

  let input: AmountInputController | undefined;
  /** The balance of the app when the sending began. */
  let known: number | undefined;
  const attach = (): AmountInputController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (input ??= attachAmountInput(element, {
        get currency() {
          return untrack(money).currency;
        },
        get locale() {
          return untrack(money).locale;
        },
        get balance() {
          return untrack(balance);
        },
        get maxLength() {
          return untrack(() => local.maxLength);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get closeAfter() {
          return untrack(() => local.closeAfter);
        },
        onChange(next, text) {
          const given = untrack(() => local.value);
          batch(() => {
            keys.set(text);
            failure.set("");
            if (given === undefined) own.set(next);
            else if (typeof given === "function" && "set" in given) given.set(next);
          });
          local.onChange?.(next);
        },
        onSend: local.onSend
          ? (sending) => {
              known = local.balance;
              return local.onSend?.(sending);
            }
          : undefined,
        onStateChange(next, error) {
          batch(() => {
            const label = words("error");
            failure.set(next === "idle" && element.hasAttribute("data-failed") ? (typeof label === "function" ? label(error) : label) : "");
            const left = local.balance;
            if (next === "sent" && left !== undefined && left === known) spent.set({ balance: left, amount: left - balance()! + value() });
            state.set(next);
          });
          local.onStateChange?.(next, error);
        },
      }));
    });
  clientEffect(
    () => {
      const next = value();
      attach()?.show(next);
    },
    { when: "interaction" },
  );
  /** What the number and the button are made of besides the amount. */
  const frame = (): string => [money().currency, money().locale, local.balance, local.isDisabled].join();
  let shape = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => input?.destroy());

  const first = untrack(() => {
    const text = typed();
    const shown = formatTyped(text, money());
    return {
      shown,
      typed: text.replace(".", decimalSign(money().locale)),
      isEmpty: !value(),
      isOver: isOver(),
      isReady: !local.isDisabled && value() > 0 && !isOver(),
    };
  });
  const hasKeypad = untrack(() => local.showKeypad !== false);
  const said = (): string =>
    state() === "sending"
      ? words("sending")
      : state() === "sent"
        ? [words("sent"), balance() === undefined ? "" : `${words("balance")} ${formatMoney(balance()!, money())}`].filter(Boolean).join(". ")
        : failure() || (isOver() ? over() : "");
  return (
    <div
      {...rest}
      ref={root}
      class={amountInputVariants().base({ class: local.class })}
      data-amount-input=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-empty={first.isEmpty ? "" : undefined}
      data-over={first.isOver ? "" : undefined}
      data-slot="amount-input"
      style={{ "--amount-input-length": String(first.shown.length) }}
    >
      {local.children}
      <div class={SLOTS.value()} data-amount-value="" data-slot="amount-input-value">
        <span aria-hidden="true" class={SLOTS.fit()} data-amount-fit="">
          <span class={SLOTS.number()} data-amount-text="" data-slot="amount-input-number">
            {first.shown}
          </span>
        </span>
        <input
          type="text"
          aria-describedby={noteId}
          aria-invalid={first.isOver ? "true" : "false"}
          aria-label={words("amount")}
          autoComplete="off"
          class={SLOTS.field()}
          data-amount-field=""
          data-rk="Enter"
          data-slot="amount-input-field"
          disabled={local.isDisabled}
          enterKeyHint={local.onSend ? "send" : "done"}
          inputMode={hasKeypad ? "none" : "decimal"}
          name={local.name}
          value={first.typed}
          onInput={() => attach()?.input()}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !local.onSend) return;
            event.preventDefault();
            const at = attach();
            if (at?.state === "sent") at.close();
            else at?.send();
          }}
        />
      </div>
      <div class={SLOTS.under()} data-amount-note="" id={noteId}>
        {failure() ? (
          <span class={SLOTS.reason()} data-slot="amount-input-error">
            {failure()}
          </span>
        ) : isOver() ? (
          <span class={SLOTS.reason()} data-slot="amount-input-over">
            {over()}
          </span>
        ) : balance() !== undefined ? (
          <button type="button" class={SLOTS.balance()} data-slot="amount-input-balance" disabled={local.isDisabled} onClick={() => attach()?.take(balance()!)}>
            {words("balance")} <span class={SLOTS.money()}>{formatMoney(balance()!, money())}</span>
            <span class={SLOTS.hidden()}>, {words("useAll")}</span>
          </button>
        ) : null}
      </div>
      {hasKeypad ? (
        <div
          class={SLOTS.pad()}
          data-amount-pad=""
          data-slot="amount-input-pad"
          onPointerDown={(event) => attach()?.press(event)}
          onClick={(event) => attach()?.press(event)}
        >
          {KEYS.map((key, i) => (
            <button
              type="button"
              aria-label={key === "back" ? words("deleteKey") : key === "." ? words("decimalKey") : undefined}
              class={SLOTS.key()}
              data-amount-key={key}
              data-slot="amount-input-key"
              disabled={local.isDisabled || (key === "." && currencyDigits(money().currency) === 0)}
              style={{ "--row": String(Math.floor(i / 3)) }}
            >
              <span class={SLOTS.keyLabel()}>{key === "back" ? <Icon icon={Delete} /> : key === "." ? decimalSign(money().locale) : key}</span>
            </button>
          ))}
        </div>
      ) : null}
      {local.onSend ? (
        <>
          <div aria-hidden="true" class={SLOTS.result()} data-amount-result="" data-slot="amount-input-result">
            <p class={SLOTS.title()}>{words("sent")}</p>
            {local.balance !== undefined ? (
              <p class={SLOTS.line()}>
                {words("balance")} <span class={SLOTS.money()} data-amount-left="" />
              </p>
            ) : null}
          </div>
          <span aria-hidden="true" class={SLOTS.halo()} data-amount-halo="" />
          <div class={SLOTS.actions()}>
            <button type="button" class={SLOTS.done()} data-amount-done="" data-slot="amount-input-done" hidden>
              <span aria-hidden="true" class={SLOTS.fill()} data-amount-fill="" />
              <span class={SLOTS.label()}>{words("done")}</span>
            </button>
            <button
              type="button"
              aria-hidden={state() === "sent" ? "true" : undefined}
              class={SLOTS.send()}
              data-amount-send=""
              data-slot="amount-input-send"
              disabled={!first.isReady}
              onClick={() => attach()?.send()}
            >
              <span class={SLOTS.face()} data-amount-face="">
                <span class={SLOTS.cut()} data-amount-cut="">
                  <span class={SLOTS.paint()} data-amount-cut="">
                    <span class={SLOTS.body()} data-amount-body="">
                      <span class={SLOTS.sendLabel()}>{sendLabel()}</span>
                      <span aria-hidden="true" class={SLOTS.wait()}>
                        <SpinnerRoot color="current" aria-label={undefined} role="presentation" />
                      </span>
                      <span aria-hidden="true" class={SLOTS.check()}>
                        <Icon icon={Check} />
                      </span>
                    </span>
                  </span>
                </span>
              </span>
            </button>
          </div>
        </>
      ) : null}
      <span class={SLOTS.hidden()} role="status" data-slot="amount-input-status">
        {said()}
      </span>
    </div>
  );
};

export { AmountInputRoot };
export type { AmountInputLabels, AmountInputRootProps };
