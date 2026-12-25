// PromoCode: a code that is typed, checked and accepted in one pill, with the amounts it changes. Spec:
// docs/design/specs/2026-12-24-shop-components-design.md.
// - Behaviour is `attachPromoCode` of `@rivetjs/cdk/promo-code`; this file is markup, words and who holds the code and its answer.
// - The closed pill is the text field already, so the first tap of a cold page opens the keyboard.
// - An accepted code is text, not a field: the field is `hidden` and stays only for the form around it.
// - Whether a code is good is up to the app: `onApply` answers, and `answer` can change later by itself.
// - After the first touch the cdk writes the state, the field, the reason and the amounts; the server renders them from the first values.
import { Button } from "@rivetjs/cdk/button";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { decimalSign, formatMoney } from "@rivetjs/cdk/money";
import { attachPromoCode } from "@rivetjs/cdk/promo-code";
import type { PromoAnswer, PromoCodeController, PromoState } from "@rivetjs/cdk/promo-code";
import { batch, createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowRight, Check, TicketPercent, X } from "lucide";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = promoCodeVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface PromoCodeLabels {
  /** On the closed pill, and the name of the field. */
  add: string;
  /** In the open field, as long as it is empty. */
  placeholder: string;
  apply: string;
  remove: string;
  /** Said to a screen reader, like the next two. */
  checking: string;
  /** `amount` is formatted, and empty when the answer has none. */
  accepted: (code: string, amount: string) => string;
  removed: string;
  /** Under the field when `onApply` was rejected: no answer came. */
  failed: string | ((error: unknown) => string);
  /** The same for `onRemove`. */
  removeFailed: string | ((error: unknown) => string);
}

const LABELS: PromoCodeLabels = {
  add: "Add a promo code",
  placeholder: "Code",
  apply: "Apply",
  remove: "Remove the code",
  checking: "Checking the code",
  accepted: (code, amount) => (amount ? `${code} accepted, ${amount} less` : `${code} accepted`),
  removed: "Code removed",
  failed: "No connection. Your code is kept, try again.",
  removeFailed: "The code could not be removed. Try again.",
};

interface PromoCodeContextValue {
  attach?: () => PromoCodeController | undefined;
  words?: <K extends keyof PromoCodeLabels>(key: K) => PromoCodeLabels[K];
  money?: () => { currency: string; locale: string };
  code?: () => string;
  answer?: () => PromoAnswer | null;
  field?: { name?: string; maxLength: number; isDisabled: () => boolean | undefined };
}

const PromoCodeContext = createContext<PromoCodeContextValue>({});
const usePromoCode = (): Required<PromoCodeContextValue> => useContext(PromoCodeContext) as Required<PromoCodeContextValue>;

/* -------------------------------------------------------------------------------------------------
 * PromoCode Root
 * -----------------------------------------------------------------------------------------------*/
interface PromoCodeRootProps extends DivProps {
  /**
   * Asks whether a code is good, once for each try, and returns the answer or a promise of it: `accepted` with the amount it takes off,
   * `refused` with the reason, `waiting` with what is missing. A rejected promise means that no answer came: the code stays in the field.
   */
  onApply: (code: string) => PromoAnswer | null | undefined | void | Promise<PromoAnswer | null | undefined | void>;
  /** The code was taken away. Return a promise and the code comes back when it is rejected. */
  onRemove?: (code: string) => unknown;
  /** The code the answer is about, an accessor or a two-way Signal. */
  code?: string | Signal<string> | (() => string);
  defaultCode?: string;
  /**
   * What is known about `code`, an accessor or a two-way Signal. Change it when something else changed: a code that waited for one more
   * product starts to work, or an accepted one ends.
   */
  answer?: PromoAnswer | null | Signal<PromoAnswer | null> | (() => PromoAnswer | null);
  defaultAnswer?: PromoAnswer | null;
  /** `"idle"`, `"editing"`, `"checking"`, `"accepted"`. */
  onStateChange?: (state: PromoState) => void;
  /** Makes a code of what is typed or pasted. @default capitals, without spaces */
  normalize?: (text: string) => string;
  /** @default 24 */
  maxLength?: number;
  /** ISO 4217 code for the amounts. @default "USD" */
  currency?: string;
  /** @default the nearest I18nProvider */
  locale?: string;
  /** Name in a form. The form gets what stands in the field, also when nobody pressed Apply. */
  name?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<PromoCodeLabels>;
  /** @default the field alone */
  children?: Content;
}

const PromoCodeRoot = (props: PromoCodeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "answer",
    "children",
    "class",
    "code",
    "currency",
    "defaultAnswer",
    "defaultCode",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "maxLength",
    "name",
    "normalize",
    "onApply",
    "onRemove",
    "onStateChange",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const ownCode = signal(untrack(() => local.defaultCode ?? ""));
  const ownAnswer = signal<PromoAnswer | null>(untrack(() => local.defaultAnswer ?? null));
  const code = (): string => {
    const given = local.code;
    return (typeof given === "function" ? given() : given) ?? ownCode();
  };
  const answer = (): PromoAnswer | null => {
    const given = local.answer;
    if (given === undefined) return ownAnswer();
    return typeof given === "function" ? given() : given;
  };
  const money = () => ({ currency: local.currency ?? "USD", locale: local.locale ?? near });
  const words = <K extends keyof PromoCodeLabels>(key: K): PromoCodeLabels[K] => local.labels?.[key] ?? LABELS[key];
  const reason = (key: "failed" | "removeFailed", error: unknown): string => {
    const text = words(key);
    return typeof text === "function" ? text(error) : text;
  };

  let promo: PromoCodeController | undefined;
  const attach = (): PromoCodeController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (promo ??= attachPromoCode(element, {
        get answer() {
          return untrack(answer);
        },
        get normalize() {
          return local.normalize;
        },
        get decimal() {
          return decimalSign(untrack(money).locale);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get checkingText() {
          return untrack(() => words("checking"));
        },
        get removedText() {
          return untrack(() => words("removed"));
        },
        acceptedText: (accepted, amount) => untrack(() => words("accepted")(accepted, amount)),
        failedText: (error) => untrack(() => reason("failed", error)),
        removeFailedText: (error) => untrack(() => reason("removeFailed", error)),
        formatAmount: (amount) => formatMoney(-amount, untrack(money)),
        onApply: (asked) => local.onApply(asked),
        onRemove: (removed) => local.onRemove?.(removed),
        onStateChange: (state) => local.onStateChange?.(state),
        onAnswer(nextCode, nextAnswer) {
          const [givenCode, givenAnswer] = untrack(() => [local.code, local.answer] as const);
          batch(() => {
            ownCode.set(nextCode);
            ownAnswer.set(nextAnswer);
            if (typeof givenCode === "function" && "set" in givenCode) givenCode.set(nextCode);
            if (typeof givenAnswer === "function" && "set" in givenAnswer) givenAnswer.set(nextAnswer);
          });
        },
      }));
    });
  clientEffect(
    () => {
      const [nextCode, nextAnswer] = [code(), answer()];
      attach()?.show(nextCode, nextAnswer);
    },
    { when: "interaction" },
  );
  onCleanup(() => promo?.destroy());

  const first = untrack(() => {
    const status = answer()?.status;
    return { state: status === "accepted" ? "accepted" : status ? "editing" : "idle", note: status === "refused" || status === "waiting" ? status : undefined };
  });
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-note={first.note}
      data-promo-code=""
      data-slot="promo-code"
      data-state={first.state}
    >
      <Provider
        token={PromoCodeContext}
        value={{
          attach,
          words,
          money,
          code,
          answer,
          field: { name: local.name, maxLength: local.maxLength ?? 24, isDisabled: () => local.isDisabled },
        }}
      >
        {local.children ?? <PromoCodeField />}
      </Provider>
      <div role="status" class={SLOTS.status()} data-promo-status="" data-slot="promo-code-status" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * PromoCode Field
 * -----------------------------------------------------------------------------------------------*/
interface PromoCodeFieldProps extends Omit<DivProps, "children"> {}

const PromoCodeField = (props: PromoCodeFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { attach, words, code, answer, field } = usePromoCode();
  const noteId = resumedId();
  const first = untrack(() => {
    const now = answer();
    return {
      code: now ? code() : "",
      reason: now && now.status !== "accepted" ? now.reason : "",
      isAccepted: now?.status === "accepted",
      isRefused: now?.status === "refused",
      isIdle: !now,
    };
  });
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.field, local.class)} data-slot="promo-code-field">
      <label
        class={SLOTS.pill()}
        data-promo-pill=""
        data-slot="promo-code-pill"
        onClick={(event) => attach()?.handle(event)}
        onFocusIn={(event) => attach()?.handle(event)}
        onInput={(event) => attach()?.handle(event)}
        onKeyDown={(event) => attach()?.handle(event)}
      >
        <span aria-hidden="true" class={SLOTS.skin()} data-promo-skin="" />
        <span aria-hidden="true" class={SLOTS.icon()}>
          <Icon icon={TicketPercent} class={SLOTS.tag()} />
          <Icon icon={Check} class={SLOTS.tick()} />
        </span>
        <span aria-hidden="true" class={SLOTS.invite()} data-slot="promo-code-invite">
          {words("add")}
        </span>
        <span class={SLOTS.text()} data-promo-text="" data-slot="promo-code-text">
          {first.isAccepted ? first.code : ""}
        </span>
        <input
          type="text"
          aria-describedby={noteId}
          aria-invalid={first.isRefused ? "true" : undefined}
          aria-label={words("add")}
          autoCapitalize="characters"
          autoComplete="off"
          class={SLOTS.input()}
          data-promo-input=""
          data-rk="Enter Escape"
          data-slot="promo-code-input"
          disabled={field.isDisabled()}
          enterKeyHint="go"
          hidden={first.isAccepted}
          maxLength={field.maxLength}
          name={field.name}
          placeholder={words("placeholder")}
          spellCheck={false}
          value={first.code}
        />
        <span class={SLOTS.end()} data-promo-end="">
          {/* The pill hears their clicks. Safari sends none for the first of two quick taps, the press of the cdk Button sends it then. */}
          <Button
            preventFocusOnPress
            aria-label={words("apply")}
            class={SLOTS.apply()}
            data-promo-apply=""
            data-slot="promo-code-apply"
            isDisabled={field.isDisabled()}
            inert={first.isIdle || first.isAccepted}
          >
            <Icon icon={ArrowRight} class={SLOTS.arrow()} />
            <span class={SLOTS.circle()} />
          </Button>
          <Button
            preventFocusOnPress
            aria-label={words("remove")}
            class={SLOTS.remove()}
            data-promo-remove=""
            data-slot="promo-code-remove"
            isDisabled={field.isDisabled()}
            inert={!first.isAccepted}
          >
            <Icon icon={X} />
          </Button>
        </span>
      </label>
      <p dir="auto" class={SLOTS.note()} data-promo-note="" data-slot="promo-code-note" id={noteId}>
        {first.reason}
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * PromoCode Summary, Line, Discount
 * -----------------------------------------------------------------------------------------------*/
interface PromoCodeSummaryProps extends Omit<JSX.IntrinsicElements["dl"], "class" | "children" | "ref"> {
  /** `PromoCode.Line` and `PromoCode.Discount`, in the order of the bill. */
  children?: Content;
  class?: string;
}

const PromoCodeSummary = (props: PromoCodeSummaryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <dl {...rest} class={composeSlotClassName(SLOTS.summary, local.class)} data-slot="promo-code-summary">
      {local.children}
    </dl>
  );
};

interface PromoCodeLineProps extends DivProps {
  /** What it is for: "Delivery". */
  children?: Content;
  /** In the smallest unit. When it changes, the digits roll, the amounts of one moment one after the other. */
  amount: number;
  /** In place of an amount of nothing: "Free". */
  zeroLabel?: string;
  /** The last line: larger, under a rule. */
  isTotal?: boolean;
}

const PromoCodeLine = (props: PromoCodeLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["amount", "children", "class", "isTotal", "zeroLabel"]);
  const { attach, money } = usePromoCode();
  const element = createRef<HTMLElement>();
  const text = (): string => (!local.amount && local.zeroLabel ? local.zeroLabel : formatMoney(local.amount, money()));
  clientEffect(
    () => {
      const next = text();
      const node = element();
      if (node) attach()?.line(node, next, local.amount);
    },
    { when: "interaction" },
  );
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-amount={local.amount}
      data-slot="promo-code-line"
      data-total={local.isTotal ? "" : undefined}
    >
      <dt class={SLOTS.label()}>{local.children}</dt>
      <dd class={SLOTS.amount()}>
        <span ref={element} data-slot="promo-code-amount">
          {untrack(text)}
        </span>
      </dd>
    </div>
  );
};

interface PromoCodeDiscountProps extends Omit<DivProps, "children"> {}

const PromoCodeDiscount = (props: PromoCodeDiscountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { money, code, answer } = usePromoCode();
  const first = untrack(() => {
    const now = answer();
    if (now?.status !== "accepted") return { isHidden: true, name: "", off: "" };
    return { isHidden: false, name: now.label ?? code(), off: now.amount === undefined ? "" : formatMoney(-now.amount, money()) };
  });
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-discount=""
      data-promo-discount=""
      data-slot="promo-code-discount"
      hidden={first.isHidden}
    >
      <dt class={SLOTS.label()} data-promo-name="">
        {first.name}
      </dt>
      <dd class={SLOTS.amount()}>
        <span data-promo-off="">{first.off}</span>
      </dd>
    </div>
  );
};

export { PromoCodeRoot, PromoCodeField, PromoCodeSummary, PromoCodeLine, PromoCodeDiscount };
export type {
  PromoAnswer,
  PromoCodeDiscountProps,
  PromoCodeFieldProps,
  PromoCodeLabels,
  PromoCodeLineProps,
  PromoCodeRootProps,
  PromoCodeSummaryProps,
  PromoState,
};
